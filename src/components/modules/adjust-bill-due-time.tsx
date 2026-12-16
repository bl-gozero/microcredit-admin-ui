import { apiData } from '@/lib/admin-auth'
import { ElMessage } from 'element-plus'
import { Button } from '@/components/ui/button'
import { adminTimeZone, formatAdminUnixSeconds } from '@/lib/admin-time'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { defineComponent, ref } from 'vue'

type Bill = { id: string | number; status: string; installment?: number; dueUnix?: number }
type DuePeriod = { number: number; dueUnix: number; latest: boolean }

function duePeriodLabel(number: number) {
  return number === 0 ? '原始到期日' : `第 ${number} 次展期到期日`
}


export const AdjustBillDueTime = defineComponent({
  props: { id: [String, Number], status: String, applicationId: Number },
  emits: ['saved'],
  setup(props, { emit }) {
    const target = ref<Bill | null>(null)
    const opened = ref(false)
    const bills = ref<Bill[]>([])
    const zone = ref('')
    const periods = ref<DuePeriod[]>([])
    const selected = ref<DuePeriod | null>(null)
    const loading = ref(false)
    const draft = ref('')
    const busy = ref(false)
    const error = ref('')

    function select(period: DuePeriod) {
      selected.value = period
      draft.value = formatAdminUnixSeconds(period.dueUnix).replace(' ', 'T')
      error.value = ''
    }

    async function selectBill(row: Bill) {
      target.value = row
      periods.value = []
      selected.value = null
      error.value = ''
      loading.value = true
      try {
        const result = await apiData<{items: DuePeriod[]}>(`demo/bills/${row.id}/due-time`)
        periods.value = result.items
        const latest = result.items.find(period => period.latest)
        if (latest) select(latest)
      } catch (reason) {
        error.value = reason instanceof Error ? reason.message : '无法加载到期期次'
      } finally {
        loading.value = false
      }
    }

    async function open() {
      opened.value = true
      zone.value = adminTimeZone.value
      bills.value = []
      target.value = null
      periods.value = []
      selected.value = null
      error.value = ''
      if (props.id !== undefined) {
        await selectBill({id:props.id,status:props.status ?? ''})
        return
      }
      loading.value = true
      try {
        const result = await apiData<{items:(Bill & {canAdjustDueTime:boolean})[]}>(`applications/${props.applicationId}/due-bills`)
        bills.value = result.items.filter(bill => bill.canAdjustDueTime)
        if (bills.value.length === 1) await selectBill(bills.value[0])
        if (!bills.value.length) error.value = '暂无可调整的账单'
      } catch (reason) {
        error.value = reason instanceof Error ? reason.message : '无法加载账单'
      } finally {
        loading.value = false
      }
    }

    function yesterday() {
      const today = formatAdminUnixSeconds(Math.floor(Date.now()/1000)).replace(' ', 'T')
      const wallTime = new Date(today + 'Z')
      wallTime.setUTCDate(wallTime.getUTCDate()-1)
      draft.value = wallTime.toISOString().slice(0,19)
    }

    async function save() {
      if (!target.value || !selected.value || !draft.value || busy.value) return
      busy.value = true
      error.value = ''
      try {
        const localTime = draft.value.length===16 ? draft.value+':00' : draft.value
        await apiData(`demo/bills/${target.value.id}/due-time`, 'PATCH', {
          localTime, timeZone: zone.value, period: selected.value.number,
          expectedDueUnix: selected.value.dueUnix,
        })
        opened.value = false
        ElMessage.success('到期时间已调整')
        emit('saved')
      } catch (reason) {
        error.value = reason instanceof Error ? reason.message : '调整到期时间失败'
      } finally {
        busy.value = false
      }
    }


    return () => <>
      <Button variant="outline" size="sm" onClick={open}>{props.applicationId ? '调整时间' : '调整到期时间'}</Button>
      <Dialog open={opened.value} onOpenChange={(value:boolean)=>{if(!value&&!busy.value&&!loading.value)opened.value=false}}>
            <DialogContent class="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>调整到期时间</DialogTitle>
                <DialogDescription>选择要调整的期次，时间按 {zone.value} 显示。</DialogDescription>
              </DialogHeader>
              {bills.value.length > 1 ? <label class="flex flex-col gap-2 text-sm">
                账单期次
                <select class="w-full rounded-md border bg-background px-3 py-2" value={target.value?.id ?? ''} disabled={busy.value||loading.value}
                  onChange={(event:Event)=>{
                    const bill = bills.value.find(bill=>String(bill.id)===(event.target as HTMLSelectElement).value)
                    if (bill) void selectBill(bill)
                  }}>
                  <option value="" disabled>请选择账单期次</option>
                  {bills.value.map(bill=><option key={bill.id} value={bill.id}>第 {bill.installment} 期 · {formatAdminUnixSeconds(bill.dueUnix ?? 0)}</option>)}
                </select>
              </label> : null}
              {loading.value ? <p role="status" class="text-sm text-muted-foreground">正在加载到期期次…</p> : null}
              <div class="grid max-h-52 gap-2 overflow-y-auto" aria-label="到期期次">
                {periods.value.map(period => <button key={period.number} type="button" disabled={busy.value}
                  aria-pressed={selected.value?.number === period.number} onClick={()=>select(period)}
                  class={['flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm',
                    selected.value?.number === period.number && 'border-primary bg-primary/5']}>
                  <span>{bills.value.length > 1 ? `第 ${target.value?.installment} 期到期日` : duePeriodLabel(period.number)} {period.latest ? <span class="text-xs text-muted-foreground">{['已结清','settled'].includes(target.value?.status ?? '') ? '最后一期' : '当前生效'}</span> : null}</span>
                  <span class="tabular-nums">{formatAdminUnixSeconds(period.dueUnix)}</span>
                </button>)}
              </div>
              {selected.value ? <>
                <label class="flex flex-col gap-2">
                  <span class="text-sm">调整后的到期时间</span>
                  <input class="w-full rounded-md border bg-background px-3 py-2" type="datetime-local" step="1" value={draft.value} disabled={busy.value}
                    onInput={(event:Event)=>{draft.value=(event.target as HTMLInputElement).value;error.value=''}} />
                </label>
                <Button class="w-fit" variant="outline" size="sm" disabled={busy.value} onClick={yesterday}>设为昨天</Button>
                <p class="text-sm text-muted-foreground">修改前 {formatAdminUnixSeconds(selected.value.dueUnix)} → 修改后 {draft.value.replace('T', ' ') || '—'}</p>
              </> : null}
              {error.value ? <p role="alert" class="text-sm text-destructive">{error.value}</p> : null}
              <DialogFooter>
                {!loading.value && !selected.value && error.value
                  ? <Button variant="outline" onClick={()=>target.value ? selectBill(target.value) : open()}>重试</Button> : null}
                <Button variant="outline" disabled={busy.value||loading.value} onClick={()=>{opened.value=false}}>取消</Button>
                <Button disabled={busy.value||!selected.value||!draft.value} onClick={save}>确认调整</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
    </>
  },
})
