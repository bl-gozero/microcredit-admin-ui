import { extensionPayments, type ExtensionPayment } from './extension-payments'
import { apiData } from '@/lib/admin-auth'
import { defineComponent, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DataTable, type Column } from '@/components/admin/data-table'
import { InfoGrid, Notice, StatusBadge } from '@/components/admin/shared'
import { bills, billFees, mutateRow, recordData, refreshAfterWrite } from '@/lib/page-data'
import { adminTimeZone, formatAdminUnixSeconds } from '@/lib/admin-time'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { money } from '@/lib/format'

type B = (typeof bills)[number]

const BillDetail = defineComponent({
  name: "BillDetail",
  inheritAttrs: false,
  setup(_, { attrs }) {
    const target = ref<{id:string; before:string; zone:string} | null>(null)
    const draft = ref('')
    const busy = ref(false)
    const error = ref('')

    function open(row: B) {
      target.value = {id:row.id, before:row.dueDate, zone:adminTimeZone.value}
      draft.value = row.dueDate.replace(' ', 'T')
      error.value = ''
    }

    function yesterday() {
      const today = formatAdminUnixSeconds(Math.floor(Date.now()/1000)).replace(' ', 'T')
      const wallTime = new Date(today + 'Z')
      wallTime.setUTCDate(wallTime.getUTCDate()-1)
      draft.value = wallTime.toISOString().slice(0,19)
    }

    async function save() {
      if (!target.value || !draft.value || busy.value) return
      busy.value = true
      error.value = ''
      try {
        const localTime = draft.value.length===16 ? draft.value+':00' : draft.value
        await mutateRow('bills', target.value.id, 'PATCH', '/due-time', {localTime,timeZone:target.value.zone})
        target.value = null
        ElMessage.success('到期时间已调整')
        await refreshAfterWrite('bills')
      } catch (reason) {
        error.value = reason instanceof Error ? reason.message : '调整到期时间失败'
      } finally {
        busy.value = false
      }
    }

    const extensions=ref<ExtensionPayment[]>([])
    const extensionsBusy=ref(false)
    const extensionsError=ref('')
    async function loadExtensions(id:string) {
      if(extensionsBusy.value)return
      extensions.value=[]
      extensionsBusy.value=true
      extensionsError.value=''
      try {
        extensions.value=(await apiData<{items:ExtensionPayment[]}>(`demo/bills/${id}/extensions`)).items
      } catch (reason) {
        extensionsError.value=reason instanceof Error?reason.message:'无法加载展期记录'
      } finally {
        extensionsBusy.value=false
      }
    }

    function render({ row }: { row: B }) {
      const {interest,service,audit,days,repayment}=billFees(row.id)
      return (
        <Sheet onOpenChange={(opened:boolean)=>{if(opened)void loadExtensions(row.id)}}>
          <SheetTrigger render={<Button variant="link" size="sm" class="h-auto p-0" />}>账单详情</SheetTrigger>
          <SheetContent class="w-full overflow-y-auto sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>账单详情</SheetTitle>
              <SheetDescription>
                申请编号 {row.loanId}
              </SheetDescription>
            </SheetHeader>
            <div class="flex flex-col gap-5 px-4 pb-6">
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">还款计划</h3>
                <InfoGrid
                  items={[
                    { label: '期数', value: row.period },
                    { label: '借款期限', value: days+' 天' },
                    { label: '还款方式', value: repayment },
                    { label: '到期日期', value: <div class="flex flex-wrap items-center gap-2">
                      <span>{row.dueDate}</span>
                      {recordData('bills',row.id)?.canAdjustDueTime ? <Button variant="outline" size="sm" onClick={()=>open(row)}>调整到期时间</Button> : null}
                    </div> },
                    { label: '账单状态', value: <StatusBadge status={row.status} /> },
                  ]}
                />
              </section>
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">费用构成</h3>
                <InfoGrid
                  items={[
                    { label: '本期本金', value: money(row.principal) },
                    { label: '整笔利息（放款时已扣）', value: money(interest) },
                    { label: '服务费（已扣）', value: money(service) },
                    { label: '审计费（已扣）', value: money(audit) },
                    { label: '到期应还', value: <span class="font-semibold">{money(row.total)}</span> },
                  ]}
                />
              </section>
              {extensionsBusy.value ? <p role="status">正在加载展期记录…</p> : extensionsError.value
                ? <div role="alert">{extensionsError.value} <Button variant="link" onClick={()=>loadExtensions(row.id)}>重试</Button></div>
                : extensionPayments(extensions.value)}
              {row.status === '已逾期' ? <Notice tone="danger">该账单已逾期，罚息与违约金将按日累计，详见逾期管理。</Notice> : null}
            </div>
          </SheetContent>
          <Dialog open={!!target.value} onOpenChange={(value:boolean)=>{if(!value&&!busy.value)target.value=null}}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>调整到期时间</DialogTitle>
                <DialogDescription>当前到期时间为 {target.value?.before}，时区为 {target.value?.zone}。</DialogDescription>
              </DialogHeader>
              <label class="flex flex-col gap-2">
                <span class="text-sm">调整后的到期时间</span>
                <input class="w-full rounded-md border bg-background px-3 py-2" type="datetime-local" step="1" value={draft.value} disabled={busy.value}
                  onInput={(event:Event)=>{draft.value=(event.target as HTMLInputElement).value;error.value=''}} />
              </label>
              <Button class="w-fit" variant="outline" size="sm" disabled={busy.value} onClick={yesterday}>设为昨天</Button>
              {error.value ? <p role="alert" class="text-sm text-destructive">{error.value}</p> : null}
              <DialogFooter>
                <Button variant="outline" disabled={busy.value} onClick={()=>{target.value=null}}>取消</Button>
                <Button disabled={busy.value||!draft.value} onClick={save}>确认调整</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </Sheet>
      )
    }
    return () => render(attrs as never)
  },
})

const columns: Column<B>[] = [
  { key: 'userPhone', header: '手机号' },
  { key: 'loanId', header: '申请编号', render: (r) => <span class="font-mono text-xs">{r.loanId}</span> },
  { key: 'period', header: '期数' },
  { key: 'principal', header: '本金', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.principal)}</span> },
  { key: 'interest', header: '利息', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.interest)}</span> },
  { key: 'otherFees', header: '其他费用', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.otherFees)}</span> },
  { key: 'total', header: '应还总额', className: 'text-right', render: (r) => <span class="font-medium tabular-nums">{money(r.total)}</span> },
  { key: 'dueDate', header: '到期日', render: (r) => <span class="tabular-nums text-muted-foreground">{r.dueDate}</span> },
  { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'actions', header: '操作', className: 'text-right', render: (r) => <BillDetail row={r} /> },
]

export const BillsModule = defineComponent({
  name: "BillsModule",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <DataTable userSearchResource="bills"
          columns={columns}
          data={bills}
          rowKey="id"
          exportName="账单列表"
          exactSearchKeys={['loanId']} searchPlaceholder="申请编号"
          filters={[{ key: 'status', label: '状态', options: ['待还款', '部分还款', '已结清', '已逾期'] }]}
        />
      )
    }
  },
})
