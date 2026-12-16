import { currencyDigits } from '@/lib/page-data'
import { defineComponent, onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/admin/shared'
import { apiData, canViewPage } from '@/lib/admin-auth'
import { formatAdminTime } from '@/lib/admin-time'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

type Row = {
  date:string; orders:number; funded:number; principal:number; recovered:number; carriedRecovery:number
  lockCost:number; missingLock:number; paymentCost:number; recoveredOrders:number
  repaidOrders:number; repeatOrders:number; payingUsers:number; repeatUsers:number
}
type DueOrder = { code:string; status:string; originalDue:string; currentDue:string|null; periodDue:string; extensionNumber:number }
type Result = {
  items:{currency:string;days:Row[];total:Row}[]
  from:string
  to:string
}

const headers = ['日期','到期件数','到期金额','应回收金额','回收金额','当日盈亏','当日盈亏占比',
  '锁机金额','支付成本','金额催回率','单量催回率','还款／展期人数','复贷人数','复贷率']
const percent = new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:2})
const ratio = (a:number,b:number) => b ? percent.format(a/b) : '—'
const customerTypes = [
  ['', '全部'], ['returning', '老客'], ['new', '新客'], ['2', '2 轮老客'],
  ['3', '3 轮老客'], ['4', '4 轮老客'], ['5', '5 轮老客'], ['6+', '6 轮及以上'],
]

export default defineComponent({
  setup() {
    const route=useRoute(), router=useRouter()
    const result=ref<Result>()
    const busy=ref(false),error=ref('')
    const filterValue=(key:string)=>typeof route.query[key]==='string' ? route.query[key] as string : ''
    const customerType=ref(filterValue('customerType')), from=ref(filterValue('from')), to=ref(filterValue('to'))
    const appliedType=ref('')
    const detail=ref<{date:string; currency:string; items:DueOrder[]; busy:boolean; error:string}>()
    async function openOrders(row:Row,currency:string) {
      const target={date:row.date,currency,items:[] as DueOrder[],busy:true,error:''}
      detail.value=target
      const current=detail.value
      try {
        const query=new URLSearchParams({date:row.date,currency,customerType:appliedType.value})
        const response=await apiData<{items:DueOrder[]}>('finance/amount-statistics/orders?'+query)
        current.items=response.items
      } catch (e) {
        current.error=e instanceof Error?e.message:'到期订单加载失败'
      } finally {
        current.busy=false
      }
    }
    async function load() {
      if (busy.value) return
      busy.value=true
      error.value=''
      try {
        const selectedType=customerType.value
        const query=new URLSearchParams({customerType:selectedType,from:from.value,to:to.value})
        const data=await apiData<Result>('finance/amount-statistics?'+query)
        result.value=data
        appliedType.value=selectedType
        from.value=data.from
        to.value=data.to
        if (route.path==='/amount-statistics' && (filterValue('from')!==data.from ||
          filterValue('to')!==data.to || filterValue('customerType')!==selectedType)) {
          await router.replace({query:{...route.query,from:data.from,to:data.to,customerType:selectedType || undefined}})
        }
      } catch(e) {
        error.value=e instanceof Error?e.message:'金额统计加载失败'
      } finally {
        busy.value=false
      }
    }
    onMounted(load)

    function reset() {
      customerType.value=''
      from.value=''
      to.value=''
      void load()
    }

    function cells(row:Row,currency:string) {
      const style = currency ? new Intl.NumberFormat('zh-CN',{style:'currency',currency,currencyDisplay:'code'}) : null
      const divisor=10**(currency ? currencyDigits(currency) : 2)
      const number = new Intl.NumberFormat('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
      const money=(value:number)=>currency==='PKR' || !style ? number.format(value/divisor) : style.format(value/divisor)
      const recovered=row.recovered+(row.carriedRecovery??0)
      const profit=recovered-row.funded-row.lockCost-row.paymentCost
      return [row.date,row.orders,money(row.funded),money(row.principal),money(recovered),
        row.missingLock?'—':money(profit),row.missingLock?'—':ratio(profit,row.funded),
        row.missingLock?'—':money(row.lockCost),money(row.paymentCost),
        ratio(recovered,row.principal),ratio(row.recoveredOrders,row.orders),row.payingUsers,
        row.repeatUsers,ratio(row.repeatOrders,row.repaidOrders)]
    }

    return ()=><div class="w-full min-w-0 space-y-4">
      <PageHeader title="金额统计" />
      <div class="min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
        <form class="flex flex-wrap items-center gap-x-5 gap-y-3 border-b px-4 py-4" onSubmit={(event:Event)=>{event.preventDefault();void load()}}>
          <label class="flex items-center gap-2 text-sm">
            <span>类型</span>
            <select class="h-9 min-w-36 rounded-md border bg-background px-3" value={customerType.value} disabled={busy.value}
              onChange={(event:Event)=>{customerType.value=(event.target as HTMLSelectElement).value}}>
              {customerTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <fieldset class="flex flex-wrap items-center gap-2 text-sm" disabled={busy.value}>
            <legend class="sr-only">选择日期</legend>
            <span aria-hidden="true">选择日期</span>
            <input type="date" aria-label="开始日期" class="h-9 rounded-md border bg-background px-3" value={from.value}
              onInput={(event:Event)=>{from.value=(event.target as HTMLInputElement).value}} />
            <span>至</span>
            <input type="date" aria-label="结束日期" class="h-9 rounded-md border bg-background px-3" value={to.value}
              onInput={(event:Event)=>{to.value=(event.target as HTMLInputElement).value}} />
          </fieldset>
          <div class="flex items-center gap-2">
            <Button class="h-9" nativeType="submit" disabled={busy.value}>{busy.value?'搜索中…':'搜索'}</Button>
            <Button class="h-9" nativeType="button" variant="outline" disabled={busy.value} onClick={reset}>重置</Button>
          </div>
        </form>
        {busy.value && <p role="status" class="px-4 py-3 text-sm text-muted-foreground">正在加载金额统计…</p>}
        {error.value && <p role="alert" class="px-4 py-3 text-sm text-destructive">{error.value}</p>}
        {!busy.value && !error.value && result.value?.items.length===0 &&
          <p class="px-4 py-10 text-center text-sm text-muted-foreground">暂无统计数据</p>}
        {result.value?.items.map(group=><section key={group.currency} class="border-b last:border-b-0">
          {group.currency && group.currency!=='PKR' && <h2 class="px-4 py-3 text-sm font-semibold">{group.currency}</h2>}
          <div class="statistics-table-scroll" tabindex={0} role="region" aria-label="金额统计表">
            <table class="whitespace-nowrap text-sm tabular-nums">
              <thead class="bg-muted/50"><tr>{headers.map((header,i)=><th key={header} scope="col" class={i===0?'px-4 py-3 text-left':'px-4 py-3 text-right'}>{header}</th>)}</tr></thead>
              <tbody>{group.days.map(row=><tr key={row.date} class="border-t">{cells(row,group.currency).map((value,i)=><td key={i} class={i===0?'px-4 py-3':'px-4 py-3 text-right'}>{i===1&&row.orders>0 ? <Button variant="link" size="sm" class="h-auto p-0 tabular-nums" onClick={()=>openOrders(row,group.currency)}>{value}</Button> : value}</td>)}</tr>)}</tbody>
              <tfoot class="border-t bg-muted/50 font-semibold"><tr>{cells(group.total,group.currency).map((value,i)=><td key={i} class={i===0?'px-4 py-3':'px-4 py-3 text-right'}>{value}</td>)}</tr></tfoot>
            </table>
          </div>
        </section>)}
      </div>
      <Dialog open={!!detail.value} onOpenChange={(open:boolean)=>{if(!open)detail.value=undefined}}>
        <DialogContent class="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>到期订单明细</DialogTitle>
            <DialogDescription>{detail.value?.date}（北京时间，按到期期次）</DialogDescription>
          </DialogHeader>
          {detail.value?.busy ? <p role="status">正在加载到期订单…</p> : detail.value?.error
            ? <p role="alert" class="text-sm text-destructive">{detail.value.error}</p>
            : !detail.value?.items.length ? <p class="text-sm text-muted-foreground">暂无到期订单</p>
            : <div class="overflow-x-auto">
              <table class="w-full whitespace-nowrap text-left text-sm">
                <thead><tr>{['申请编号','期次','本期到期时间','原到期时间','当前到期时间','订单状态'].map(label=><th key={label} scope="col" class="px-3 py-2">{label}</th>)}</tr></thead>
                <tbody>{detail.value.items.map(order=><tr key={order.code+'-'+order.extensionNumber} class="border-t">
                  <td class="px-3 py-2">{canViewPage('/applications') ? <RouterLink class="text-primary underline" to={{path:'/applications',query:{search:order.code}}}>{order.code}</RouterLink> : order.code}</td>
                  <td class="px-3 py-2">{order.extensionNumber===0?'原期':`第 ${order.extensionNumber} 次展期后`}</td>
                  <td class="px-3 py-2">{formatAdminTime(order.periodDue)}</td>
                  <td class="px-3 py-2">{formatAdminTime(order.originalDue)}</td>
                  <td class="px-3 py-2">{order.currentDue ? formatAdminTime(order.currentDue) : '—'}</td>
                  <td class="px-3 py-2">{{funded:'放款成功',settled:'已结清'}[order.status] ?? order.status}</td>
                </tr>)}</tbody>
              </table>
            </div>}
        </DialogContent>
      </Dialog>
          </div>
  },
})
