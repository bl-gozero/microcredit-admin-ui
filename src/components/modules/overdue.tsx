import { defineComponent, shallowRef } from 'vue'
import { Bell, Lock } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { Notice, StatusBadge } from '@/components/admin/shared'
import { feeConfig, overdueLoans } from '@/lib/mock-data'
import { money } from '@/lib/format'

type O = (typeof overdueLoans)[number]

const LEVELS = [
  { name: '逾期初期', range: '1–3 天', desc: '短信 / 推送提醒，按日计罚息与违约金' },
  { name: '逾期中期', range: '4 天以上', desc: '客服电话提醒，可发起谷歌账户远程锁机' },
  { name: '封顶', range: `违约金达本金 ${feeConfig.liquidatedCapRate}%`, desc: '违约金停止累计，罚息继续计算' },
]

export const OverdueModule = defineComponent({
  name: "OverdueModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(overdueLoans)
    const setRows = (next: typeof rowsState.value | ((previous: typeof rowsState.value) => typeof rowsState.value)) => {
      rowsState.value = typeof next === "function" ? next(rowsState.value) : next
    }

    return () => {
      const rows = rowsState.value
      const setStatus = (loanId: string, status: string) => setRows((p) => p.map((r) => (r.loanId === loanId ? { ...r, status: status as O['status'] } : r)))

      const columns: Column<O>[] = [
        { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
        { key: 'userName', header: '用户名称' },
        { key: 'loanId', header: '贷款编号', render: (r) => <span class="font-mono text-xs">{r.loanId}</span> },
        { key: 'dueDate', header: '到期日期', render: (r) => <span class="tabular-nums text-muted-foreground">{r.dueDate}</span> },
        { key: 'days', header: '逾期天数', className: 'text-right', render: (r) => <span class="font-medium text-destructive tabular-nums">{r.days} 天</span> },
        { key: 'principal', header: '本金', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.principal)}</span> },
        { key: 'penalty', header: '罚息', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.penalty)}</span> },
        { key: 'liquidated', header: '违约金', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.liquidated)}</span> },
        { key: 'total', header: '应还合计', className: 'text-right', render: (r) => <span class="font-semibold tabular-nums">{money(r.total)}</span> },
        { key: 'level', header: '逾期等级', render: (r) => <StatusBadge status={r.level} /> },
        { key: 'status', header: '处理状态', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) => (
            <div class="flex justify-end gap-1">
              <ActionDialog
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label="发送还款提醒">
                    <Bell />
                  </Button>
                }
                title={`向 ${r.userName} 发送还款提醒`}
                description={`将通过短信与推送发送逾期提醒，当前应还 ${money(r.total)}。`}
                onConfirm={() => setStatus(r.loanId, '已提醒')}
              />
              <ActionDialog
                trigger={
                  <Button variant="ghost" size="icon-sm" aria-label="远程锁机" disabled={r.status === '已锁机'}>
                    <Lock />
                  </Button>
                }
                title="发起谷歌账户远程锁机"
                description={`设备：${r.device}。锁机后用户结清欠款可自动解锁，该操作需记录操作原因。`}
                requireReason
                destructive
                confirmLabel="确认锁机"
                onConfirm={() => setStatus(r.loanId, '已锁机')}
              />
            </div>
          ),
        },
      ]

      return (
        <div class="flex flex-col gap-4">
          <div class="grid gap-3 md:grid-cols-3">
            {LEVELS.map((l) => (
              <Card key={l.name} class="gap-2 py-4">
                <CardHeader class="px-4">
                  <CardTitle class="flex items-center justify-between text-sm">
                    <StatusBadge status={l.name} />
                    <span class="text-xs font-normal text-muted-foreground">{l.range}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent class="px-4 text-xs text-muted-foreground">{l.desc}</CardContent>
              </Card>
            ))}
          </div>
          <Notice tone="warning">
            计费规则：罚息 = 本金 × {feeConfig.penaltyDailyRate}% × 逾期天数；违约金 = 本金 × {feeConfig.liquidatedDailyRate}% × 逾期天数，最高不超过本金的 {feeConfig.liquidatedCapRate}%。
          </Notice>
          <DataTable
            columns={columns}
            data={rows}
            rowKey="loanId"
            exportName="逾期列表"
            searchKeys={['userId', 'userName', 'loanId']}
            filters={[
              { key: 'level', label: '等级', options: ['逾期初期', '逾期中期', '封顶'] },
              { key: 'status', label: '状态', options: ['待处理', '已提醒', '已锁机', '协商中'] },
            ]}
          />
        </div>
      )
    }
  },
})
