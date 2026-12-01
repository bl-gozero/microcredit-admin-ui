'use client'

import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DataTable, type Column } from '@/components/admin/data-table'
import { FlowSteps } from '@/components/admin/flow-steps'
import { InfoGrid, Notice, StatusBadge } from '@/components/admin/shared'
import { APPLICATION_FLOW, applications, feeConfig } from '@/lib/mock-data'
import { money } from '@/lib/format'

type A = (typeof applications)[number]

const upfrontRate = feeConfig.interestRate + feeConfig.serviceFeeRate + feeConfig.auditFeeRate

function stepIndex(status: string) {
  const idx = APPLICATION_FLOW.indexOf(status as (typeof APPLICATION_FLOW)[number])
  if (idx >= 0) return idx
  if (status === '待补充资料') return 1
  if (status === '审核未通过') return 2
  return 0
}

function DetailSheet({ row }: { row: A }) {
  const fees = (row.amount * upfrontRate) / 100
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="link" size="sm" className="h-auto p-0" />}>详情</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>申请详情 · {row.id}</SheetTitle>
          <SheetDescription>
            {row.userName}（{row.userId}）· {row.appliedAt}
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 px-4 pb-6">
          <FlowSteps steps={APPLICATION_FLOW} current={stepIndex(row.status)} failed={row.status === '审核未通过'} />
          {row.status === '审核未通过' ? <Notice tone="danger">审核未通过：设备评估额度不满足申请金额或命中风险规则。</Notice> : null}
          {row.status === '待补充资料' ? <Notice tone="warning">已通知用户补充资料，等待用户重新提交。</Notice> : null}
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">申请信息</h3>
            <InfoGrid
              items={[
                { label: '贷款产品', value: row.product },
                { label: '申请金额', value: money(row.amount) },
                { label: '借款期限', value: row.term },
                { label: '申请状态', value: <StatusBadge status={row.status} /> },
              ]}
            />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">设备与额度评估</h3>
            <InfoGrid
              items={[
                { label: '申请设备', value: row.device },
                { label: '型号库评估额度', value: money(row.assessedLimit) },
                { label: '评估结果', value: <StatusBadge status={row.result === '—' ? '待评估' : row.result} /> },
                { label: '谷歌账户授权', value: stepIndex(row.status) > 4 ? '已授权' : '未授权' },
              ]}
            />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">费用明细（放款时扣除）</h3>
            <InfoGrid
              items={[
                { label: `利息（${feeConfig.interestRate}%）`, value: money((row.amount * feeConfig.interestRate) / 100) },
                { label: `服务费（${feeConfig.serviceFeeRate}%）`, value: money((row.amount * feeConfig.serviceFeeRate) / 100) },
                { label: `审计费（${feeConfig.auditFeeRate}%）`, value: money((row.amount * feeConfig.auditFeeRate) / 100) },
                { label: '实际到账金额', value: <span className="font-semibold text-primary">{money(row.amount - fees)}</span> },
                { label: '到期应还本金', value: money(row.amount) },
              ]}
            />
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}

const columns: Column<A>[] = [
  { key: 'id', header: '申请编号', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
  { key: 'userId', header: '用户编号', render: (r) => <span className="font-mono text-xs">{r.userId}</span> },
  { key: 'userName', header: '用户名称' },
  { key: 'product', header: '贷款产品' },
  { key: 'amount', header: '申请金额', className: 'text-right', render: (r) => <span className="tabular-nums">{money(r.amount)}</span> },
  { key: 'term', header: '期限' },
  { key: 'appliedAt', header: '申请时间', render: (r) => <span className="tabular-nums text-muted-foreground">{r.appliedAt}</span> },
  { key: 'status', header: '申请状态', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'result', header: '审核结果' },
  { key: 'actions', header: '操作', className: 'text-right', render: (r) => <DetailSheet row={r} /> },
]

export function ApplicationsModule() {
  return (
    <DataTable
      columns={columns}
      data={applications}
      rowKey="id"
      exportName="贷款申请"
      searchKeys={['id', 'userId', 'userName']}
      searchPlaceholder="申请编号 / 用户编号 / 姓名"
      filters={[
        {
          key: 'status',
          label: '状态',
          options: ['已提交', '审核中', '待补充资料', '审核通过', '审核未通过', '待签署合同', '谷歌授权', '放款处理中', '放款成功', '已取消'],
        },
        { key: 'product', label: '产品', options: ['7天极速贷', '新客专享贷', '复借提额贷'] },
      ]}
    />
  )
}
