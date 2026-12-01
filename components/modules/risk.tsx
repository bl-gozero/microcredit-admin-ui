'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { riskRules, riskWarnings } from '@/lib/mock-data'

type Rule = (typeof riskRules)[number]
type Warning = (typeof riskWarnings)[number]

export function RiskModule() {
  const [rules, setRules] = useState(riskRules)
  const [warnings, setWarnings] = useState(riskWarnings)
  const setWarning = (id: string, status: string) => setWarnings((p) => p.map((w) => (w.id === id ? { ...w, status: status as Warning['status'] } : w)))

  const ruleCols: Column<Rule>[] = [
    { key: 'id', header: '规则编号', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
    { key: 'name', header: '规则名称', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'desc', header: '触发条件', render: (r) => <span className="text-muted-foreground">{r.desc}</span> },
    { key: 'action', header: '命中动作', render: (r) => <StatusBadge status={r.action} /> },
    { key: 'hits', header: '近30天命中', className: 'text-right', render: (r) => <span className="tabular-nums">{r.hits}</span> },
    {
      key: 'enabled',
      header: '启用',
      render: (r) => (
        <Switch
          checked={r.enabled}
          aria-label={`启用规则 ${r.name}`}
          onCheckedChange={(v) => setRules((p) => p.map((x) => (x.id === r.id ? { ...x, enabled: v } : x)))}
        />
      ),
    },
  ]

  const warnCols: Column<Warning>[] = [
    { key: 'id', header: '预警编号', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
    { key: 'userId', header: '用户编号', render: (r) => <span className="font-mono text-xs">{r.userId}</span> },
    { key: 'rule', header: '命中规则' },
    { key: 'level', header: '风险等级', render: (r) => <StatusBadge status={`${r.level}风险`} /> },
    { key: 'time', header: '触发时间', render: (r) => <span className="tabular-nums text-muted-foreground">{r.time}</span> },
    { key: 'status', header: '处理状态', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: '人工复核',
      className: 'text-right',
      render: (r) =>
        ['待复核', '复核中'].includes(r.status) ? (
          <div className="flex justify-end gap-3">
            <ActionDialog
              trigger={
                <Button variant="link" size="sm" className="h-auto p-0">
                  放行
                </Button>
              }
              title="复核放行"
              requireReason
              reasonLabel="复核意见"
              onConfirm={() => setWarning(r.id, '已放行')}
            />
            <ActionDialog
              trigger={
                <Button variant="link" size="sm" className="h-auto p-0 text-destructive">
                  拒绝
                </Button>
              }
              title="复核拒绝"
              requireReason
              reasonLabel="拒绝原因"
              destructive
              onConfirm={() => setWarning(r.id, '已拒绝')}
            />
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">已处理</span>
        ),
    },
  ]

  return (
    <Tabs defaultValue="rules">
      <TabsList>
        <TabsTrigger value="rules">风险规则</TabsTrigger>
        <TabsTrigger value="warnings">风险预警 / 人工复核</TabsTrigger>
      </TabsList>
      <TabsContent value="rules">
        <DataTable columns={ruleCols} data={rules} rowKey="id" exportName="风险规则" />
      </TabsContent>
      <TabsContent value="warnings">
        <DataTable
          columns={warnCols}
          data={warnings}
          rowKey="id"
          exportName="风险预警"
          searchKeys={['id', 'userId']}
          filters={[
            { key: 'level', label: '等级', options: ['高', '中', '低'] },
            { key: 'status', label: '状态', options: ['待复核', '复核中', '已放行', '已拒绝'] },
          ]}
        />
      </TabsContent>
    </Tabs>
  )
}
