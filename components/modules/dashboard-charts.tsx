'use client'

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { dashboardTrend } from '@/lib/mock-data'

const config = {
  newUsers: { label: '新增用户', color: 'var(--chart-1)' },
  applications: { label: '贷款申请', color: 'var(--chart-2)' },
  disbursed: { label: '放款金额', color: 'var(--chart-1)' },
  repaid: { label: '还款金额', color: 'var(--chart-2)' },
  approvalRate: { label: '审核通过率 %', color: 'var(--chart-2)' },
  overdueRate: { label: '逾期率 %', color: 'var(--chart-4)' },
} satisfies ChartConfig

function ChartCard({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
        <CardDescription className="text-xs">{desc}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

const axis = { tickLine: false, axisLine: false, tickMargin: 8, fontSize: 11 }

export function DashboardCharts() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="用户增长与贷款申请趋势" desc="口径：按注册时间 / 申请提交时间统计，自然日">
        <ChartContainer config={config} className="h-64 w-full">
          <AreaChart data={dashboardTrend} margin={{ left: -16, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" {...axis} minTickGap={24} />
            <YAxis {...axis} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Area dataKey="newUsers" type="monotone" stroke="var(--color-newUsers)" fill="var(--color-newUsers)" fillOpacity={0.15} />
            <Area dataKey="applications" type="monotone" stroke="var(--color-applications)" fill="var(--color-applications)" fillOpacity={0.15} />
          </AreaChart>
        </ChartContainer>
      </ChartCard>
      <ChartCard title="放款与还款金额趋势" desc="口径：以资金渠道确认成功时间为准">
        <ChartContainer config={config} className="h-64 w-full">
          <BarChart data={dashboardTrend.slice(-14)} margin={{ left: -4, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" {...axis} />
            <YAxis {...axis} tickFormatter={(v) => `${Math.round(v / 10000)}万`} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="disbursed" fill="var(--color-disbursed)" radius={3} />
            <Bar dataKey="repaid" fill="var(--color-repaid)" radius={3} />
          </BarChart>
        </ChartContainer>
      </ChartCard>
      <ChartCard title="贷款审核通过率" desc="口径：审核通过数 ÷ 当日完成审核申请数（型号库自动评估）">
        <ChartContainer config={config} className="h-56 w-full">
          <LineChart data={dashboardTrend} margin={{ left: -16, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" {...axis} minTickGap={24} />
            <YAxis {...axis} domain={[50, 90]} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line dataKey="approvalRate" type="monotone" stroke="var(--color-approvalRate)" strokeWidth={2} dot={false} />
          </LineChart>
        </ChartContainer>
      </ChartCard>
      <ChartCard title="逾期率趋势" desc="口径：当前逾期本金 ÷ 当前在贷本金">
        <ChartContainer config={config} className="h-56 w-full">
          <LineChart data={dashboardTrend} margin={{ left: -16, right: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="date" {...axis} minTickGap={24} />
            <YAxis {...axis} domain={[0, 10]} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line dataKey="overdueRate" type="monotone" stroke="var(--color-overdueRate)" strokeWidth={2} dot={false} />
          </LineChart>
        </ChartContainer>
      </ChartCard>
    </div>
  )
}
