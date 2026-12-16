import { formatAdminTime } from '@/lib/admin-time'
import { defineComponent, onMounted, ref } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { Button } from '@/components/ui/button'
import { apiData } from '@/lib/admin-auth'
import { RotateCcw, Search } from 'lucide-vue-next'

type Row = {
  id:number
  kind:string
  amountMinor:number
  balanceMinor:number
  bookedAt:string
  lockPending:boolean
  balancePending:boolean
}
type Result = { from:string; to:string; items:Row[] }
const headers = ['日期','金额','当前系统余额','金额类型']
const labels:Record<string,string> = { disbursement:'放款', repayment:'还款', extension:'展期' }
const typeStyles:Record<string,string> = {
  disbursement:'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-200',
  repayment:'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  extension:'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200',
}
const number = new Intl.NumberFormat('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
const cash=(minor:number)=>number.format(minor/100)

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
        const result=await apiData<Result>('cash-flow?'+query)
        from.value=result.from
        to.value=result.to
        data.value=result
      } catch(e) {
        error.value=e instanceof Error?e.message:'收支统计加载失败'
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
      <PageHeader title="收支统计" />
      <div class="min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
        <form class="flex flex-wrap items-center gap-x-5 gap-y-3 border-b bg-muted/20 p-4 sm:px-6" onSubmit={(event:Event)=>{event.preventDefault();void load()}}>
          <fieldset class="flex flex-wrap items-center gap-2 text-sm" disabled={busy.value}>
            <legend class="sr-only">选择日期</legend>
            <span aria-hidden="true" class="font-medium">入账日期</span>{dateInput('开始日期',from)}<span class="text-muted-foreground">至</span>{dateInput('结束日期',to)}
          </fieldset>
          <div class="flex items-center gap-2">
            <Button class="h-9" nativeType="submit" disabled={busy.value}><Search class="size-4" aria-hidden="true" />{busy.value?'搜索中…':'搜索'}</Button>
            <Button class="h-9" nativeType="button" variant="outline" disabled={busy.value} onClick={reset}><RotateCcw class="size-4" aria-hidden="true" />重置</Button>
          </div>
        </form>
        {busy.value && <p role="status" class="px-4 py-3 text-sm text-muted-foreground">正在加载收支统计…</p>}
        {error.value && <p role="alert" class="px-4 py-3 text-sm text-destructive">{error.value}</p>}
        {!busy.value && !error.value && data.value?.items.length===0 && <p class="px-4 py-10 text-center text-sm text-muted-foreground">暂无统计数据</p>}
        {data.value && data.value.items.length>0 && <div class="statistics-table-scroll" tabindex={0} role="region" aria-label="收支统计表">
          <table class="whitespace-nowrap text-sm tabular-nums">
            <thead class="bg-muted/40 text-muted-foreground"><tr>{headers.map((label,i)=>
              <th key={label} scope="col" class={['px-4 py-3 font-medium sm:px-6',i===0||i===3?'text-left':'text-right']}>{label}</th>)}</tr></thead>
            <tbody>{data.value.items.map(row=><tr key={row.kind+'-'+row.id} class="border-t hover:bg-muted/30">
              <td class="px-4 py-3 text-muted-foreground sm:px-6">{formatAdminTime(row.bookedAt)}</td>
              <td class="px-4 py-3 text-right sm:px-6">
                <span class={['font-semibold',row.amountMinor>0?'text-emerald-700 dark:text-emerald-300':row.amountMinor<0?'text-rose-700 dark:text-rose-300':'']}>
                {row.amountMinor>0?'+':''}{cash(row.amountMinor)}
                </span>
                {row.lockPending && <span class="block text-xs text-muted-foreground">锁机费待折算</span>}
              </td>
              <td class="px-4 py-3 text-right sm:px-6">
                <span class="font-semibold">{cash(row.balanceMinor)}</span>
                {row.balancePending && <span class="block text-xs text-muted-foreground">含待折算锁机费</span>}
              </td>
              <td class="px-4 py-3 sm:px-6">
                <span class={['inline-flex rounded-full px-2.5 py-1 text-xs font-medium',typeStyles[row.kind]??'bg-muted text-muted-foreground']}>
                  {labels[row.kind]??row.kind}
                </span>
              </td>
            </tr>)}</tbody>
          </table>
        </div>}
      </div>
    </div>
  },
})
