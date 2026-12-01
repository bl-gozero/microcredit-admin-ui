import { defineComponent } from 'vue'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DataTable, type Column } from '@/components/admin/data-table'
import { InfoGrid, Notice, StatusBadge } from '@/components/admin/shared'
import { bills, feeConfig } from '@/lib/mock-data'
import { money } from '@/lib/format'

type B = (typeof bills)[number]

const BillDetail = defineComponent({
  name: "BillDetail",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({ row }: { row: B }) {
      const service = (row.principal * feeConfig.serviceFeeRate) / 100
      const audit = (row.principal * feeConfig.auditFeeRate) / 100
      return (
        <Sheet>
          <SheetTrigger render={<Button variant="link" size="sm" class="h-auto p-0" />}>账单详情</SheetTrigger>
          <SheetContent class="w-full overflow-y-auto sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>账单 {row.id}</SheetTitle>
              <SheetDescription>
                贷款 {row.loanId} · 用户 {row.userId}
              </SheetDescription>
            </SheetHeader>
            <div class="flex flex-col gap-5 px-4 pb-6">
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">还款计划</h3>
                <InfoGrid
                  items={[
                    { label: '期数', value: row.period },
                    { label: '还款方式', value: '到期一次性还款' },
                    { label: '到期日期', value: row.dueDate },
                    { label: '账单状态', value: <StatusBadge status={row.status} /> },
                  ]}
                />
              </section>
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">费用构成</h3>
                <InfoGrid
                  items={[
                    { label: '借款本金', value: money(row.principal) },
                    { label: `利息（${feeConfig.interestRate}%，放款时已扣）`, value: money(row.interest) },
                    { label: `服务费（${feeConfig.serviceFeeRate}%，已扣）`, value: money(service) },
                    { label: `审计费（${feeConfig.auditFeeRate}%，已扣）`, value: money(audit) },
                    { label: '到期应还', value: <span class="font-semibold">{money(row.total)}</span> },
                  ]}
                />
              </section>
              {row.status === '已逾期' ? <Notice tone="danger">该账单已逾期，罚息与违约金将按日累计，详见逾期管理。</Notice> : null}
            </div>
          </SheetContent>
        </Sheet>
      )
    }
    return () => render(attrs as never)
  },
})

const columns: Column<B>[] = [
  { key: 'id', header: '账单编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
  { key: 'loanId', header: '贷款编号', render: (r) => <span class="font-mono text-xs">{r.loanId}</span> },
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
        <DataTable
          columns={columns}
          data={bills}
          rowKey="id"
          exportName="账单列表"
          searchKeys={['id', 'userId', 'loanId']}
          filters={[{ key: 'status', label: '状态', options: ['待还款', '部分还款', '已结清', '已逾期'] }]}
        />
      )
    }
  },
})
