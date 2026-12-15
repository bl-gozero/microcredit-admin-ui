import { RangeFilter } from './range-filter'
import { defineComponent, type VNodeChild } from 'vue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendChart, type ChartConfig } from '@/components/ui/chart'
import { dashboardTrend, dashboardRange, dashboardLoading, dashboardError, retryOverview } from '@/lib/page-data'

const config = {
  newUsers: { label: '新增用户', color: 'var(--chart-1)' },
  applications: { label: '贷款申请', color: 'var(--chart-2)' },
  disbursed: { label: '放款金额', color: 'var(--chart-1)' },
  repaid: { label: '还款金额', color: 'var(--chart-2)' },
  approvalRate: { label: '审核通过率 %', color: 'var(--chart-2)' },
  overdueRate: { label: '逾期率 %', color: 'var(--chart-4)' },
} satisfies ChartConfig

const ChartCard = defineComponent({
  name: "ChartCard",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    function render({ title, desc, children }: { title: string; desc: string; children: VNodeChild }) {
      return (
        <Card>
          <CardHeader>
            <CardTitle class="text-sm">{title}</CardTitle>
            <CardDescription class="text-xs">{desc}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      )
    }
    return () => render({ ...attrs, children: slots.default?.() } as never)
  },
})

export const DashboardCharts = defineComponent({
  name: "DashboardCharts",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <section class="grid gap-4" aria-labelledby="dashboard-trends">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="dashboard-trends" class="text-base font-semibold">趋势分析</h2>
              <p class="text-xs text-muted-foreground">
                {dashboardRange.value && `${dashboardRange.value.from} 至 ${dashboardRange.value.to} · `}北京时间
              </p>
            </div>
            <RangeFilter />
          </div>
          {dashboardLoading.value && <p role="status" class="text-sm text-muted-foreground">正在加载趋势数据…</p>}
          {dashboardError.value && <div role="alert" class="text-sm text-destructive">
            {dashboardError.value} <button type="button" class="underline" onClick={retryOverview}>重试</button>
          </div>}
          <div class="grid gap-4 lg:grid-cols-2" aria-busy={dashboardLoading.value}>
          <ChartCard title="用户增长与贷款申请趋势" desc="口径：按注册时间 / 申请提交时间统计，自然日">
            <TrendChart data={dashboardTrend} config={config} keys={["newUsers", "applications"]} mode="area" />
          </ChartCard>
          <ChartCard title="放款与还款金额趋势" desc="口径：以资金渠道确认成功时间为准">
            <TrendChart data={dashboardTrend} config={config} keys={["disbursed", "repaid"]} mode="bar" />
          </ChartCard>
          <ChartCard title="贷款审核通过率" desc="口径：审核通过数 ÷ 当日完成审核申请数（型号库自动评估）">
            <TrendChart data={dashboardTrend} config={config} keys={["approvalRate"]} max={100} />
          </ChartCard>
          <ChartCard title="逾期率趋势" desc="口径：当前逾期本金 ÷ 当前在贷本金">
            <TrendChart data={dashboardTrend} config={config} keys={["overdueRate"]} max={100} />
          </ChartCard>
          </div>
        </section>
      )
    }
  },
})
