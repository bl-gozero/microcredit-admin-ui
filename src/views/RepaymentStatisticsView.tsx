import { defineComponent, onMounted, ref } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { Button } from '@/components/ui/button'
import { apiData } from '@/lib/admin-auth'

type Row = {
  date: string; orders: number; paid: number; early: number
  onTime: number; extended: number; latePaid: number; lateOpen: number; badDebt: number; buckets: number[]
}
type Result = { from: string; to: string; days: Row[]; total: Row }
const kinds = [['','全部'],['returning','老客'],['new','新客'],['2','2 轮老客'],['3','3 轮老客'],['4','4 轮老客'],['5','5 轮老客'],['6+','6 轮及以上']]
const horizons = [1,3,7,15,30]
const headers = [
  ['账单日期'],['到期件数'],['已还单量'],['提前还款单量'],['提前还款率','提前还款单量 ÷ 到期件数'],
  ['首逾率','（到期件数 − 到期时及之前已完成件数）÷ 到期件数'],['逾期率','未还订单数 ÷ 到期件数'],
  ['正常还款单量'],['展期单量'],['展期率','展期单量 ÷ 到期件数'],
  ['逾期已还'],['逾期中'],['坏账','未处理且逾期超过 30 天的订单数 ÷ 到期件数'],
  ...horizons.flatMap(days=>[[`D${days}`],[`D${days}逾期率`,`1 −（正常还款单量 + 截至 D${days} 的累计单量）÷ 到期件数`]]),
]
const percent = new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:2})
function cells(row:Row) {
  const ratio=(count:number)=>row.orders ? percent.format(count/row.orders) : '—'
  let cumulative=row.onTime
  return [row.date,row.orders,row.paid,row.early,ratio(row.early),ratio(row.orders-row.onTime),ratio(row.orders-row.paid),row.onTime,
    row.extended,ratio(row.extended),row.latePaid,row.lateOpen,ratio(row.badDebt),...row.buckets.flatMap(count=>{
      cumulative+=count
      return [count,ratio(row.orders-cumulative)]
    })]
}

export default defineComponent({
  setup() {
    const data=ref<Result>(), busy=ref(false), error=ref('')
    const from=ref(''),to=ref(''),customerType=ref('')
    async function load() {
      if(busy.value)return
      error.value=''
      busy.value=true
      try {
        const query=new URLSearchParams({from:from.value,to:to.value,customerType:customerType.value})
        const result=await apiData<Result>('finance/repayment-statistics?'+query)
        from.value=result.from
        to.value=result.to
        data.value=result
      } catch(e) {
        error.value=e instanceof Error?e.message:'还款统计加载失败'
      } finally {
        busy.value=false
      }
    }
    onMounted(load)
    function reset() {
      from.value=''
      to.value=''
      customerType.value=''
      void load()
    }
    const dateInput=(label:string, field:typeof from)=><input type="date" aria-label={label}
      class="h-9 rounded-md border bg-background px-3" value={field.value}
      onInput={(event:Event)=>{field.value=(event.target as HTMLInputElement).value}} />
    const row=(r:Row)=><tr key={r.date} class="border-t">{cells(r).map((value,i)=>
      <td key={i} class={i===0?'px-4 py-3':'px-4 py-3 text-right'}>{value}</td>)}</tr>
    return ()=><div class="w-full min-w-0 space-y-4">
      <PageHeader title="还款统计" description="按北京时间和各期到期日统计，成功展期计为上一期完成。" />
      <div class="min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
        <form class="flex flex-wrap items-center gap-x-5 gap-y-3 border-b px-4 py-4" onSubmit={(event:Event)=>{event.preventDefault();void load()}}>
          <label class="flex items-center gap-2 text-sm">类型
            <select class="h-9 min-w-36 rounded-md border bg-background px-3" value={customerType.value} disabled={busy.value}
              onChange={(event:Event)=>{customerType.value=(event.target as HTMLSelectElement).value}}>
              {kinds.map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <fieldset class="flex flex-wrap items-center gap-2 text-sm" disabled={busy.value}>
            <legend class="sr-only">选择日期</legend>
            <span aria-hidden="true">选择日期</span>{dateInput('开始日期',from)}<span>至</span>{dateInput('结束日期',to)}
          </fieldset>
          <div class="flex items-center gap-2">
            <Button class="h-9" nativeType="submit" disabled={busy.value}>{busy.value?'搜索中…':'搜索'}</Button>
            <Button class="h-9" nativeType="button" variant="outline" disabled={busy.value} onClick={reset}>重置</Button>
          </div>
        </form>
        {busy.value && <p role="status" class="px-4 py-3 text-sm text-muted-foreground">正在加载还款统计…</p>}
        {error.value && <p role="alert" class="px-4 py-3 text-sm text-destructive">{error.value}</p>}
        {!busy.value && !error.value && data.value?.days.length===0 && <p class="px-4 py-10 text-center text-sm text-muted-foreground">暂无统计数据</p>}
        {data.value && data.value.days.length>0 && <div class="statistics-table-scroll" tabindex={0} role="region" aria-label="还款统计表">
          <table class="whitespace-nowrap text-sm tabular-nums">
            <thead class="bg-muted/50"><tr>{headers.map(([label,formula],i)=>
              <th key={label} scope="col" title={formula} class={i===0?'px-4 py-3 text-left':'px-4 py-3 text-right'}>{label}</th>)}</tr></thead>
            <tbody>{data.value.days.map(row)}</tbody>
            <tfoot class="border-t bg-muted/50 font-semibold">{row(data.value.total)}</tfoot>
          </table>
        </div>}
      </div>
    </div>
  },
})
