import { defineComponent, shallowRef } from 'vue'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { Notice, StatusBadge } from '@/components/admin/shared'
import { disbursements } from '@/lib/mock-data'
import { money } from '@/lib/format'

type D = (typeof disbursements)[number]

export const DisbursementsModule = defineComponent({
  name: "DisbursementsModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(disbursements)
    const setRows = (next: typeof rowsState.value | ((previous: typeof rowsState.value) => typeof rowsState.value)) => {
      rowsState.value = typeof next === "function" ? next(rowsState.value) : next
    }

    return () => {
      const rows = rowsState.value
      const setStatus = (id: string, status: string) => setRows((p) => p.map((r) => (r.id === id ? { ...r, status: status as D['status'] } : r)))

      const base: Column<D>[] = [
        { key: 'id', header: '放款编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'loanId', header: '贷款编号', render: (r) => <span class="font-mono text-xs">{r.loanId}</span> },
        { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
        { key: 'amount', header: '借款本金', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.amount)}</span> },
        { key: 'fees', header: '扣除费用', className: 'text-right', render: (r) => <span class="tabular-nums text-muted-foreground">-{money(r.fees)}</span> },
        { key: 'actual', header: '实际到账', className: 'text-right', render: (r) => <span class="font-medium tabular-nums">{money(r.actual)}</span> },
        { key: 'account', header: '收款账户' },
        { key: 'channel', header: '放款渠道' },
        { key: 'appliedAt', header: '申请时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.appliedAt}</span> },
        { key: 'status', header: '放款状态', render: (r) => <StatusBadge status={r.status} /> },
      ]

      const withActions: Column<D>[] = [
        ...base,
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) =>
            r.status === '待放款' ? (
              <ActionDialog
                trigger={
                  <Button size="sm" class="h-7">
                    确认放款
                  </Button>
                }
                title="确认放款"
                description={`将向 ${r.account} 发放 ${money(r.actual)}（已扣除费用 ${money(r.fees)}）。资金操作需二次确认。`}
                onConfirm={() => setStatus(r.id, '放款处理中')}
              />
            ) : r.status === '放款失败' ? (
              <div class="flex justify-end gap-3">
                <ActionDialog
                  trigger={
                    <Button variant="link" size="sm" class="h-auto p-0">
                      重新提交
                    </Button>
                  }
                  title="重新提交放款"
                  requireReason
                  reasonLabel="处理说明"
                  onConfirm={() => setStatus(r.id, '放款处理中')}
                />
                <ActionDialog
                  trigger={
                    <Button variant="link" size="sm" class="h-auto p-0 text-destructive">
                      取消放款
                    </Button>
                  }
                  title="取消放款"
                  requireReason
                  destructive
                  onConfirm={() => setStatus(r.id, '已取消')}
                />
              </div>
            ) : (
              <span class="text-xs text-muted-foreground">—</span>
            ),
        },
      ]

      const pending = rows.filter((r) => ['待放款', '放款处理中'].includes(r.status))
      const failed = rows.filter((r) => r.status === '放款失败')

      return (
        <Tabs defaultValue="pending">
          <TabsList>
            <TabsTrigger value="pending">放款申请（{pending.length}）</TabsTrigger>
            <TabsTrigger value="records">放款记录</TabsTrigger>
            <TabsTrigger value="failed">放款失败处理（{failed.length}）</TabsTrigger>
          </TabsList>
          <TabsContent value="pending" class="flex flex-col gap-3">
            <Notice>放款前置条件：合同已签署、谷歌账户授权已完成。实际到账金额 = 借款本金 − 利息 − 服务费 − 审计费。</Notice>
            <DataTable columns={withActions} data={pending} rowKey="id" exportName="放款申请" searchKeys={['id', 'loanId', 'userId']} />
          </TabsContent>
          <TabsContent value="records">
            <DataTable
              columns={base}
              data={rows}
              rowKey="id"
              exportName="放款记录"
              searchKeys={['id', 'loanId', 'userId']}
              filters={[
                { key: 'status', label: '状态', options: ['待放款', '放款处理中', '放款成功', '放款失败', '已取消'] },
                { key: 'channel', label: '渠道', options: ['GCash', 'Maya', '银行转账'] },
              ]}
            />
          </TabsContent>
          <TabsContent value="failed">
            <DataTable columns={withActions} data={failed} rowKey="id" />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
