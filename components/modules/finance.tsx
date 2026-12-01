'use client'

import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Landmark, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatCard, StatusBadge } from '@/components/admin/shared'
import { dashboardStats, dashboardTrend, reconAnomalies, transactions } from '@/lib/mock-data'
import { money } from '@/lib/format'

type T = (typeof transactions)[number]
type RA = (typeof reconAnomalies)[number]

const txCols: Column<T>[] = [
  { key: 'id', header: '流水编号', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
  { key: 'bizId', header: '业务编号', render: (r) => <span className="font-mono text-xs">{r.bizId}</span> },
  { key: 'userId', header: '用户编号', render: (r) => <span className="font-mono text-xs">{r.userId}</span> },
  { key: 'type', header: '资金类型' },
  {
    key: 'amount',
    header: '金额',
    className: 'text-right',
    render: (r) => (
      <span className={r.direction === '收入' ? 'tabular-nums text-success' : 'tabular-nums'}>
        {r.direction === '收入' ? '+' : '-'}
        {money(r.amount)}
      </span>
    ),
  },
  { key: 'direction', header: '方向' },
  { key: 'time', header: '交易时间', render: (r) => <span className="tabular-nums text-muted-foreground">{r.time}</span> },
  { key: 'channel', header: '支付渠道' },
  { key: 'status', header: '交易状态', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'voucher', header: '凭证', render: (r) => <span className="font-mono text-xs">{r.voucher}</span> },
]

function Reports() {
  const last = dashboardTrend.slice(-7)
  const disbursed = last.reduce((s, d) => s + d.disbursed, 0)
  const repaid = last.reduce((s, d) => s + d.repaid, 0)
  const fees = disbursed * 0.2
  const rows = [
    ['放款总额（近7日）', money(disbursed)],
    ['还款总额（近7日）', money(repaid)],
    ['利息 / 服务费 / 审计费收入', money(fees)],
    ['罚息及违约金收入', money(repaid * 0.018)],
    ['退款支出', money(repaid * 0.004)],
    ['支付渠道手续费', money(disbursed * 0.006)],
  ]
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-sm">周报 · 收支汇总</CardTitle>
          <Button variant="outline" size="sm">
            导出报表
          </Button>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col divide-y text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">每日资金明细（近7日）</CardTitle>
        </CardHeader>
        <CardContent>
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-2 text-left font-normal">日期</th>
                <th className="py-2 text-right font-normal">放款</th>
                <th className="py-2 text-right font-normal">还款</th>
                <th className="py-2 text-right font-normal">逾期率</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {last.map((d) => (
                <tr key={d.date}>
                  <td className="py-2 tabular-nums">{d.date}</td>
                  <td className="py-2 text-right tabular-nums">{money(d.disbursed)}</td>
                  <td className="py-2 text-right tabular-nums">{money(d.repaid)}</td>
                  <td className="py-2 text-right tabular-nums">{d.overdueRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}

export function FinanceModule() {
  const [recon, setRecon] = useState(reconAnomalies)
  const f = dashboardStats.funds

  const reconCols: Column<RA>[] = [
    { key: 'id', header: '异常编号', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
    { key: 'date', header: '对账日期' },
    { key: 'type', header: '异常类型' },
    { key: 'bizId', header: '业务编号', render: (r) => <span className="font-mono text-xs">{r.bizId}</span> },
    { key: 'internal', header: '系统金额', className: 'text-right', render: (r) => <span className="tabular-nums">{money(r.internal)}</span> },
    { key: 'channel', header: '渠道金额', className: 'text-right', render: (r) => <span className="tabular-nums">{money(r.channel)}</span> },
    { key: 'diff', header: '差额', className: 'text-right', render: (r) => <span className={r.diff !== 0 ? 'font-medium text-destructive tabular-nums' : 'tabular-nums'}>{money(r.diff)}</span> },
    { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: '操作',
      className: 'text-right',
      render: (r) =>
        r.status !== '已解决' ? (
          <ActionDialog
            trigger={
              <Button variant="link" size="sm" className="h-auto p-0">
                处理
              </Button>
            }
            title={`处理对账异常 ${r.id}`}
            requireReason
            reasonLabel="处理结果说明"
            onConfirm={() => setRecon((p) => p.map((x) => (x.id === r.id ? { ...x, status: '已解决' } : x)))}
          />
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="账户资金余额" value={money(f.balance)} icon={Wallet} />
        <StatCard label="今日放款" value={money(f.todayDisbursed)} icon={ArrowUpRight} />
        <StatCard label="今日还款" value={money(f.todayRepaid)} icon={ArrowDownLeft} />
        <StatCard label="待收本金" value={money(f.outstandingPrincipal)} icon={Landmark} />
      </div>
      <Tabs defaultValue="tx">
        <TabsList>
          <TabsTrigger value="tx">资金流水</TabsTrigger>
          <TabsTrigger value="recon">对账管理</TabsTrigger>
          <TabsTrigger value="report">财务报表</TabsTrigger>
        </TabsList>
        <TabsContent value="tx">
          <DataTable
            columns={txCols}
            data={transactions}
            rowKey="id"
            exportName="资金流水"
            searchKeys={['id', 'bizId', 'userId']}
            filters={[
              { key: 'type', label: '类型', options: ['贷款放款', '用户还款', '提前还款', '退款', '支付手续费'] },
              { key: 'status', label: '状态', options: ['成功', '处理中', '失败'] },
            ]}
          />
        </TabsContent>
        <TabsContent value="recon">
          <DataTable columns={reconCols} data={recon} rowKey="id" exportName="对账异常" />
        </TabsContent>
        <TabsContent value="report">
          <Reports />
        </TabsContent>
      </Tabs>
    </div>
  )
}
