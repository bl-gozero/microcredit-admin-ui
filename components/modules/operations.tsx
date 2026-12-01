'use client'

import { Plus } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { announcements, channelStats } from '@/lib/mock-data'
import { num } from '@/lib/format'

type N = (typeof announcements)[number]
type CS = (typeof channelStats)[number]

const annCols: Column<N>[] = [
  { key: 'id', header: '编号', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
  { key: 'title', header: '公告标题', render: (r) => <span className="font-medium">{r.title}</span> },
  { key: 'type', header: '类型' },
  { key: 'author', header: '发布人' },
  { key: 'publishedAt', header: '发布时间', render: (r) => <span className="tabular-nums text-muted-foreground">{r.publishedAt}</span> },
  { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.status} /> },
  {
    key: 'actions',
    header: '操作',
    className: 'text-right',
    render: (r) => (
      <div className="flex justify-end gap-3">
        <Button variant="link" size="sm" className="h-auto p-0">
          编辑
        </Button>
        {r.status === '已发布' ? (
          <Button variant="link" size="sm" className="h-auto p-0 text-destructive">
            撤回
          </Button>
        ) : (
          <Button variant="link" size="sm" className="h-auto p-0">
            发布
          </Button>
        )}
      </div>
    ),
  },
]

const statCols: Column<CS>[] = [
  { key: 'name', header: '推广渠道', render: (r) => <span className="font-medium">{r.name}</span> },
  { key: 'registered', header: '注册用户', className: 'text-right', render: (r) => <span className="tabular-nums">{num(r.registered)}</span> },
  { key: 'verified', header: '完成认证', className: 'text-right', render: (r) => <span className="tabular-nums">{num(r.verified)}</span> },
  { key: 'applied', header: '提交申请', className: 'text-right', render: (r) => <span className="tabular-nums">{num(r.applied)}</span> },
  { key: 'disbursed', header: '成功放款', className: 'text-right', render: (r) => <span className="tabular-nums">{num(r.disbursed)}</span> },
  { key: 'conversion', header: '注册→放款转化', className: 'text-right', render: (r) => <span className="font-medium tabular-nums">{r.conversion}%</span> },
]

const chartConfig = {
  registered: { label: '注册', color: 'var(--chart-1)' },
  applied: { label: '申请', color: 'var(--chart-2)' },
  disbursed: { label: '放款', color: 'var(--chart-3)' },
} satisfies ChartConfig

export function OperationsModule() {
  return (
    <Tabs defaultValue="announcements">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="announcements">公告管理</TabsTrigger>
          <TabsTrigger value="promotion">推广统计</TabsTrigger>
        </TabsList>
        <Button>
          <Plus data-icon="inline-start" /> 新建公告
        </Button>
      </div>
      <TabsContent value="announcements">
        <DataTable
          columns={annCols}
          data={announcements}
          rowKey="id"
          filters={[
            { key: 'type', label: '类型', options: ['系统公告', '产品公告', '服务通知', '维护通知', '政策更新通知'] },
            { key: 'status', label: '状态', options: ['草稿', '待发布', '已发布'] },
          ]}
        />
      </TabsContent>
      <TabsContent value="promotion" className="flex flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">渠道转化漏斗</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-72 w-full">
              <BarChart data={channelStats} accessibilityLayer>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={48} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="registered" fill="var(--color-registered)" radius={3} />
                <Bar dataKey="applied" fill="var(--color-applied)" radius={3} />
                <Bar dataKey="disbursed" fill="var(--color-disbursed)" radius={3} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <DataTable columns={statCols} data={channelStats} rowKey="name" exportName="推广统计" />
      </TabsContent>
    </Tabs>
  )
}
