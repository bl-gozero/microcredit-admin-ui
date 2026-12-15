import { currencyDigits } from '@/lib/page-data'
import { defineComponent, onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/admin/shared'
import { apiData } from '@/lib/admin-auth'

type Row = {
  date:string; orders:number; funded:number; principal:number; recovered:number
  lockCost:number; missingLock:number; paymentCost:number; recoveredOrders:number
  repaidOrders:number; repeatOrders:number; payingUsers:number; repeatUsers:number
}
type Result = {
  items:{currency:string;days:Row[];total:Row}[]
  collectConfigured:boolean
  payoutConfigured:boolean
  from:string
  to:string
}

const headers = ['日期','到期件数','到期金额','应回收金额','实际回收金额','当日盈亏','当日盈亏占比',
  '锁机金额','支付成本','金额催回率','单量催回率','还款／展期人数','复贷人数','复贷率']
const percent = new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:2})
const ratio = (a:number,b:number) => b ? percent.format(a/b) : '—'
const customerTypes = [
  ['', '全部'], ['returning', '老客'], ['new', '新客'], ['2', '2 轮老客'],
  ['3', '3 轮老客'], ['4', '4 轮老客'], ['5', '5 轮老客'], ['6+', '6 轮及以上'],
]

export default defineComponent({
  setup() {
    const result=ref<Result>()
    const busy=ref(false),error=ref('')
    const customerType=ref(''), from=ref(''), to=ref('')
    async function load() {
      if (busy.value) return
      busy.value=true
      error.value=''
      try {
        const query=new URLSearchParams({customerType:customerType.value,from:from.value,to:to.value})
        const data=await apiData<Result>('finance/amount-statistics?'+query)
        result.value=data
        from.value=data.from
        to.value=data.to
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
      const profit=row.recovered-row.funded-row.lockCost-row.paymentCost
      const estimate=row.missingLock>0 || (row.recoveredOrders>0 && !result.value?.collectConfigured) ||
        (row.repaidOrders>0 && !result.value?.payoutConfigured)
      return [row.date,row.orders,money(row.funded),money(row.principal),money(row.recovered),
        money(profit)+(estimate?'（暂估）':''),ratio(profit,row.funded),
        money(row.lockCost)+(row.missingLock?`（缺 ${row.missingLock} 单）`:''),money(row.paymentCost),
        ratio(row.recovered,row.principal),ratio(row.recoveredOrders,row.orders),row.payingUsers,
        row.repeatUsers,ratio(row.repeatOrders,row.repaidOrders)]
    }

    return ()=><div class="space-y-4">
      <PageHeader title="金额统计" description="按北京时间统计原到期订单。支付成本按启用渠道费率估算。" />
      <form class="flex flex-wrap items-center gap-3" onSubmit={(event:Event)=>{event.preventDefault();void load()}}>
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
        <Button nativeType="submit" disabled={busy.value}>{busy.value?'搜索中…':'搜索'}</Button>
        <Button nativeType="button" variant="outline" disabled={busy.value} onClick={reset}>重置</Button>
      </form>
      {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
      {result.value&&(!result.value.collectConfigured||!result.value.payoutConfigured)&&<p class="text-sm text-muted-foreground">
        缺少{!result.value.collectConfigured&&!result.value.payoutConfigured?'代收和代付':!result.value.collectConfigured?'代收':'代付'}费率，相关支付成本暂按 0 估算。
      </p>}
      {result.value?.items.map(group=><section key={group.currency} class="rounded-lg border bg-card">
        {group.currency&&<h2 class="px-4 py-3 text-sm font-semibold">{group.currency}</h2>}
        <div class="overflow-x-auto">
          <table class="w-full whitespace-nowrap text-sm tabular-nums">
            <thead class="bg-muted/50"><tr>{headers.map((header,i)=><th key={header} scope="col" class={i===0?'px-4 py-3 text-left':'px-4 py-3 text-right'}>{header}</th>)}</tr></thead>
            <tbody>{group.days.map(row=><tr key={row.date} class="border-t">{cells(row,group.currency).map((value,i)=><td key={i} class={i===0?'px-4 py-3':'px-4 py-3 text-right'}>{value}</td>)}</tr>)}</tbody>
            <tfoot class="border-t bg-muted/50 font-semibold"><tr>{cells(group.total,group.currency).map((value,i)=><td key={i} class={i===0?'px-4 py-3':'px-4 py-3 text-right'}>{value}</td>)}</tr></tfoot>
          </table>
        </div>
      </section>)}
    </div>
  },
})
