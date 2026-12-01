import { defineComponent, shallowRef } from 'vue'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { repayments } from '@/lib/mock-data'
import { money } from '@/lib/format'

type R = (typeof repayments)[number]

export const RepaymentsModule = defineComponent({
  name: "RepaymentsModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(repayments)
    const setRows = (next: typeof rowsState.value | ((previous: typeof rowsState.value) => typeof rowsState.value)) => {
      rowsState.value = typeof next === "function" ? next(rowsState.value) : next
    }

    return () => {
      const rows = rowsState.value
      const setStatus = (id: string, status: string) => setRows((p) => p.map((r) => (r.id === id ? { ...r, status: status as R['status'] } : r)))

      const base: Column<R>[] = [
        { key: 'id', header: '还款编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
        { key: 'loanId', header: '贷款编号', render: (r) => <span class="font-mono text-xs">{r.loanId}</span> },
        { key: 'due', header: '应还金额', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.due)}</span> },
        { key: 'paid', header: '实还金额', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.paid)}</span> },
        { key: 'paidAt', header: '还款时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.paidAt}</span> },
        { key: 'method', header: '还款方式' },
        { key: 'txId', header: '交易流水', render: (r) => <span class="font-mono text-xs">{r.txId}</span> },
        {
          key: 'status',
          header: '还款状态',
          render: (r) => (
            <div class="flex items-center gap-1.5">
              <StatusBadge status={r.status} />
              {r.early ? <Badge variant="outline">提前还款</Badge> : null}
            </div>
          ),
        },
      ]

      const anomalyCols: Column<R>[] = [
        ...base,
        {
          key: 'actions',
          header: '处理',
          className: 'text-right',
          render: (r) => (
            <div class="flex justify-end gap-3">
              <ActionDialog
                trigger={
                  <Button variant="link" size="sm" class="h-auto p-0">
                    人工确认入账
                  </Button>
                }
                title="人工确认入账"
                description="请核对渠道回单后确认，操作将记录至操作日志。"
                requireReason
                reasonLabel="核对说明"
                onConfirm={() => setStatus(r.id, '已还款')}
              />
              <ActionDialog
                trigger={
                  <Button variant="link" size="sm" class="h-auto p-0">
                    发起退款
                  </Button>
                }
                title="发起退款"
                requireReason
                destructive
                onConfirm={() => setStatus(r.id, '已退款')}
              />
            </div>
          ),
        },
      ]

      const early = rows.filter((r) => r.early)
      const anomalies = rows.filter((r) => ['还款失败', '处理中'].includes(r.status))

      return (
        <Tabs defaultValue="records">
          <TabsList>
            <TabsTrigger value="records">还款记录</TabsTrigger>
            <TabsTrigger value="early">提前还款（{early.length}）</TabsTrigger>
            <TabsTrigger value="anomaly">还款异常（{anomalies.length}）</TabsTrigger>
          </TabsList>
          <TabsContent value="records">
            <DataTable
              columns={base}
              data={rows}
              rowKey="id"
              exportName="还款记录"
              searchKeys={['id', 'userId', 'loanId', 'txId']}
              filters={[
                { key: 'status', label: '状态', options: ['待还款', '处理中', '已还款', '还款失败', '已逾期', '已退款'] },
                { key: 'method', label: '方式', options: ['GCash', 'Maya', '7-Eleven', '银行转账'] },
              ]}
            />
          </TabsContent>
          <TabsContent value="early">
            <DataTable columns={base} data={early} rowKey="id" exportName="提前还款" />
          </TabsContent>
          <TabsContent value="anomaly">
            <DataTable columns={anomalyCols} data={anomalies} rowKey="id" />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
