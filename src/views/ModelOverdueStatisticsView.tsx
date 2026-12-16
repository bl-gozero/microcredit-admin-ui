import { computed, defineComponent, onMounted, ref } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { Button } from '@/components/ui/button'
import { apiData } from '@/lib/admin-auth'

type Row = {
  key:string
  model:string
  registered:number
  applications:number
  funded:number
  overdue:number
}
type Result = { from:string; to:string; items:Row[] }
const headers = ['手机型号','型号注册数量','型号申请数量','型号放款单量','型号逾期单量','型号逾期率']
const percent = new Intl.NumberFormat('zh-CN',{style:'percent',maximumFractionDigits:2})

export default defineComponent({
  setup() {
    const data=ref<Result>(), busy=ref(false), error=ref('')
    const from=ref(''),to=ref('')
    const ascending=ref(false)
    const rows=computed(()=>[...(data.value?.items??[])].sort((a,b)=>{
      if (!a.funded || !b.funded) {
        return Number(b.funded>0)-Number(a.funded>0) || a.model.localeCompare(b.model,'zh-CN')
      }
      const delta=a.overdue/a.funded-b.overdue/b.funded
      return (ascending.value?delta:-delta) || a.model.localeCompare(b.model,'zh-CN')
    }))
    async function load() {
      if(busy.value)return
      error.value=''
      busy.value=true
      try {
        const query=new URLSearchParams({from:from.value,to:to.value})
        const result=await apiData<Result>('finance/model-overdue-statistics?'+query)
        from.value=result.from
        to.value=result.to
        data.value=result
      } catch(e) {
        error.value=e instanceof Error?e.message:'型号逾期加载失败'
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
    return ()=><div class="w-full min-w-0 space-y-4">
      <PageHeader title="型号逾期" />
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
        {busy.value && <p role="status" class="px-4 py-3 text-sm text-muted-foreground">正在加载型号逾期…</p>}
        {error.value && <p role="alert" class="px-4 py-3 text-sm text-destructive">{error.value}</p>}
        {!busy.value && !error.value && data.value?.items.length===0 && <p class="px-4 py-10 text-center text-sm text-muted-foreground">暂无统计数据</p>}
        {data.value && data.value.items.length>0 && <div class="statistics-table-scroll" tabindex={0} role="region" aria-label="型号逾期表">
          <table class="whitespace-nowrap text-sm tabular-nums">
            <thead class="bg-muted/50"><tr>{headers.map((label,i)=>
              <th key={label} scope="col" aria-sort={i===5?(ascending.value?'ascending':'descending'):undefined}
                class={i===0?'px-4 py-3 text-left':'px-4 py-3 text-right'}>
                {i===5
                  ? <button type="button" class="rounded focus-visible:outline focus-visible:outline-2" onClick={()=>{ascending.value=!ascending.value}}>
                      {label} <span aria-hidden="true">{ascending.value?'↑':'↓'}</span>
                    </button>
                  : label}
              </th>)}</tr></thead>
            <tbody>{rows.value.map(row=><tr key={row.key} class="border-t hover:bg-muted/30">
              <td class="px-4 py-3">{row.model}</td>
              <td class="px-4 py-3 text-right">{row.registered}</td>
              <td class="px-4 py-3 text-right">{row.applications}</td>
              <td class="px-4 py-3 text-right">{row.funded}</td>
              <td class="px-4 py-3 text-right">{row.overdue}</td>
              <td class={['px-4 py-3 text-right',row.overdue*5>row.funded*2?'font-semibold text-destructive':'']}>
                {row.funded?percent.format(row.overdue/row.funded):'—'}
              </td>
            </tr>)}</tbody>
                      </table>
        </div>}
      </div>
    </div>
  },
})
