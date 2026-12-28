import { defineComponent, onMounted, ref } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { Button } from '@/components/ui/button'
import { apiData } from '@/lib/admin-auth'

type Row = {
  date:string
  installations:number|null
  sentSms:number|null
  registered:number
  paidTraffic:number|null
  organicTraffic:number|null
  firstLoans:number
}
type Result = { from:string; to:string; days:Row[]; total:Row }
const headers = ['日期','安装数量','实际短信发送量','注册人数','注册率','渠道流量','自然流量','总流量','放款数量','新客放款率']
const percent = new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:2})
const ratio = (count:number,total:number|null)=>total?percent.format(count/total):'—'

function cells(row:Row) {
  const paidTraffic = row.paidTraffic ?? 0
  const organicTraffic = row.organicTraffic ?? 0
  const registrationRate = ratio(row.registered, row.installations)
  return [row.date,row.installations??0,row.sentSms??'',row.registered,registrationRate,
    paidTraffic,organicTraffic,paidTraffic + organicTraffic,row.firstLoans,ratio(row.firstLoans,row.registered)]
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
        const result=await apiData<Result>('finance/installation-statistics?'+query)
        from.value=result.from
        to.value=result.to
        data.value=result
      } catch(e) {
        error.value=e instanceof Error?e.message:'安装统计加载失败'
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
      <td key={i} class={i===0?'px-4 py-3':'px-4 py-3 text-right'}>{value}</td>)}</tr>
    const totalRow = ({ days, total }: Result) => {
      const sentSms = total.sentSms ?? days.reduce((sum, day) => sum + (day.sentSms ?? 0), 0)
      const paidTraffic = total.paidTraffic ?? days.reduce((sum, day) => sum + (day.paidTraffic ?? 0), 0)
      const organicTraffic = total.organicTraffic ?? days.reduce((sum, day) => sum + (day.organicTraffic ?? 0), 0)
      return row({ ...total, sentSms, paidTraffic, organicTraffic })
    }
    return ()=><div class="w-full min-w-0 space-y-4">
      <PageHeader title="安装统计" />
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
        {busy.value && <p role="status" class="px-4 py-3 text-sm text-muted-foreground">正在加载安装统计…</p>}
        {error.value && <p role="alert" class="px-4 py-3 text-sm text-destructive">{error.value}</p>}
        {!busy.value && !error.value && data.value?.days.length===0 && <p class="px-4 py-10 text-center text-sm text-muted-foreground">暂无统计数据</p>}
        {data.value && data.value.days.length>0 && <div class="statistics-table-scroll" tabindex={0} role="region" aria-label="安装统计表">
          <table class="whitespace-nowrap text-sm tabular-nums">
            <thead class="bg-muted/50"><tr>{headers.map((label,i)=>
              <th key={label} scope="col" class={i===0?'px-4 py-3 text-left':'px-4 py-3 text-right'}>{label}</th>)}</tr></thead>
            <tbody>{data.value.days.map(day => row({ ...day, sentSms: day.sentSms ?? 0 }))}</tbody>
            <tfoot class="border-t bg-muted/50 font-semibold">{totalRow(data.value)}</tfoot>
          </table>
        </div>}
      </div>
    </div>
  },
})
