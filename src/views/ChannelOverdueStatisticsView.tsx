import { defineComponent, onMounted, ref } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { Button } from '@/components/ui/button'
import { apiData } from '@/lib/admin-auth'

type Row = {
  date:string
  company:string
  registered:number
  funded:number
  overdue:number
  applicants:number
}
type Result = { from:string; to:string; days:Row[]; total:Row }
const headers = ['日期','公司名','新客注册数量','新客放款数量','新客放款率','新客逾期率','新客逾期单量','新客申请人数','新客申请率']
const percent = new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:2})
const ratio = (count:number,total:number)=>total?percent.format(count/total):'—'

function cells(row:Row) {
  return [row.date,row.company,row.registered,row.funded,ratio(row.funded,row.registered),
    ratio(row.overdue,row.funded),row.overdue,row.applicants,ratio(row.applicants,row.registered)]
}

export default defineComponent({
  setup() {
    const data=ref<Result>(), busy=ref(false), error=ref('')
    const from=ref(''),to=ref('')
    async function load() {
      if(busy.value)return
      error.value=''
      busy.value=true
      try {
        const query=new URLSearchParams({from:from.value,to:to.value})
        const result=await apiData<Result>('finance/channel-overdue-statistics?'+query)
        from.value=result.from
        to.value=result.to
        data.value=result
      } catch(e) {
        error.value=e instanceof Error?e.message:'渠道逾期加载失败'
      } finally {
        busy.value=false
      }
    }
    onMounted(load)
    function reset() {
      from.value=''
      to.value=''

      void load()
    }
    const dateInput=(label:string, field:typeof from)=><input type="date" aria-label={label}
      class="h-9 rounded-md border bg-background px-3" value={field.value}
      onInput={(event:Event)=>{field.value=(event.target as HTMLInputElement).value}} />
    const row=(r:Row)=><tr key={r.date} class="border-t">{cells(r).map((value,i)=>
      <td key={i} class={i<2?'px-4 py-3':'px-4 py-3 text-right'}>{value}</td>)}</tr>
    return ()=><div class="w-full min-w-0 space-y-4">
      <PageHeader title="渠道逾期" />
      <div class="min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
        <form class="flex flex-wrap items-center gap-x-5 gap-y-3 border-b px-4 py-4" onSubmit={(event:Event)=>{event.preventDefault();void load()}}>
          <fieldset class="flex flex-wrap items-center gap-2 text-sm" disabled={busy.value}>
            <legend class="sr-only">选择日期</legend>
            <span aria-hidden="true">选择日期</span>{dateInput('开始日期',from)}<span>至</span>{dateInput('结束日期',to)}
          </fieldset>
          <div class="flex items-center gap-2">
            <Button class="h-9" nativeType="submit" disabled={busy.value}>{busy.value?'搜索中…':'搜索'}</Button>
            <Button class="h-9" nativeType="button" variant="outline" disabled={busy.value} onClick={reset}>重置</Button>
          </div>
        </form>
        {busy.value && <p role="status" class="px-4 py-3 text-sm text-muted-foreground">正在加载渠道逾期…</p>}
        {error.value && <p role="alert" class="px-4 py-3 text-sm text-destructive">{error.value}</p>}
        {!busy.value && !error.value && data.value?.days.length===0 && <p class="px-4 py-10 text-center text-sm text-muted-foreground">暂无统计数据</p>}
        {data.value && data.value.days.length>0 && <div class="statistics-table-scroll" tabindex={0} role="region" aria-label="渠道逾期表">
          <table class="whitespace-nowrap text-sm tabular-nums">
            <thead class="bg-muted/50"><tr>{headers.map((label,i)=>
              <th key={label} scope="col" class={i<2?'px-4 py-3 text-left':'px-4 py-3 text-right'}>{label}</th>)}</tr></thead>
            <tbody>{data.value.days.map(row)}</tbody>
            <tfoot class="border-t bg-muted/50 font-semibold">{row(data.value.total)}</tfoot>
          </table>
        </div>}
      </div>
    </div>
  },
})
