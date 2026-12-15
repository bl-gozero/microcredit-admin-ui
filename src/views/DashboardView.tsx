import { defineComponent, type VNodeChild } from 'vue'
import { ElCard } from 'element-plus'
import {
  UserPlus,
  Users,
  BadgeCheck,
  UserX,
  FileInput,
  Clock,
  CheckCircle2,
  XCircle,
  Banknote,
  Wallet,
  PiggyBank,
  AlarmClock,
  TrendingDown,
  ShieldAlert,
  AlertTriangle,
} from 'lucide-vue-next'
import { PageHeader, StatCard } from '@/components/admin/shared'
import { DashboardCharts } from '@/components/modules/dashboard-charts'
import { dashboardStats as s, dashboardAmounts, currencyDigits, type OverviewAmounts } from '@/lib/page-data'
import { compactMoney, num } from '@/lib/format'

type AmountField=Exclude<keyof OverviewAmounts,'currency'>
function currencyValues(format:(row:OverviewAmounts)=>string, empty:string) {
  const rows=dashboardAmounts.value
  if(!rows)return '—'
  if(!rows.length)return empty
  return rows.map(row=><span key={row.currency} class="block">
    <span class="whitespace-nowrap">{format(row)}</span>
    {row.currency!=='PKR' && <> <span class="whitespace-nowrap text-xs font-medium text-muted-foreground">{row.currency}</span></>}
  </span>)
}
const funds=(field:AmountField)=>currencyValues(row=>compactMoney(row[field]/10**currencyDigits(row.currency)),'0')
const overdueRate=()=>currencyValues(row=>row.principalMinor>0
  ? num(Math.round(row.overdueMinor/row.principalMinor*10000)/100)+'%'
  : '—','—')

const Section = defineComponent({
  name: "Section",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    function render({ title, children }: { title: string; children: VNodeChild }) {
      return (
        <ElCard shadow="never" class="metric-panel" aria-labelledby={`sec-${title}`} bodyStyle={{ padding: 0 }} v-slots={{
          header: () => <h2 id={`sec-${title}`} class="text-sm font-semibold">{title}</h2>,
          default: () => children,
        }} />
      )
    }
    return () => render({ ...attrs, children: slots.default?.() } as never)
  },
})

const DashboardPage = defineComponent({
  name: "DashboardPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="数据总览" description="用户、贷款、资金与风险指标" />

          <div class="grid gap-4 min-[1220px]:grid-cols-2">
          <Section title="用户数据">
            <div class="dashboard-metrics grid grid-cols-2 sm:grid-cols-4">
              <StatCard label="用户总数" value={num(s.users.total)} icon={Users} />
              <StatCard label="今日新增" value={num(s.users.today)} icon={UserPlus} tone="success" />
              <StatCard label="本周新增" value={num(s.users.week)} />
              <StatCard label="本月新增" value={num(s.users.month)} />
              <StatCard label="已提交认证人数" value={num(s.users.verifying)} />
              <StatCard label="已完成认证" value={num(s.users.verified)} icon={BadgeCheck} tone="success" />
              <StatCard label="账户受限" value={num(s.users.restricted)} icon={UserX} tone="danger" />
            </div>
          </Section>

          <Section title="贷款数据">
            <div class="dashboard-metrics grid grid-cols-2 sm:grid-cols-3">
              <StatCard label="贷款申请总数" value={num(s.loans.total)} icon={FileInput} />
              <StatCard label="今日申请" value={num(s.loans.today)} />
              <StatCard label="待审核" value={num(s.loans.pending)} icon={Clock} tone="warning" />
              <StatCard label="审核通过" value={num(s.loans.approved)} icon={CheckCircle2} tone="success" />
              <StatCard label="审核未通过" value={num(s.loans.rejected)} icon={XCircle} tone="danger" />
              <StatCard label="已放款" value={num(s.loans.disbursed)} icon={Banknote} tone="success" />
            </div>
          </Section>

          <Section title="资金数据">
            <div class="dashboard-metrics grid grid-cols-2 sm:grid-cols-4">
              <StatCard label="累计放款金额" value={funds('fundedMinor')} icon={Banknote} />
              <StatCard label="今日放款金额" value={funds('todayFundedMinor')} />
              <StatCard label="本月放款金额" value={funds('monthFundedMinor')} />
              <StatCard label="累计回款金额" value={funds('repaidMinor')} icon={Wallet} tone="success" />
              <StatCard label="今日回款金额" value={funds('todayRepaidMinor')} />
              <StatCard label="待回收本金" value={funds('principalMinor')} icon={PiggyBank} tone="warning" />
              <StatCard label="当前贷款余额" value={funds('balanceMinor')} />
            </div>
          </Section>

          <Section title="风险数据">
            <div class="dashboard-metrics grid grid-cols-2 sm:grid-cols-3">
              <StatCard label="当前逾期笔数" value={num(s.risk.overdueCount)} icon={AlarmClock} tone="danger" />
              <StatCard label="当前逾期金额" value={funds('overdueMinor')} tone="danger" />
              <StatCard label="逾期率" value={overdueRate()} icon={TrendingDown} tone="warning" hint="逾期本金 ÷ 在贷本金" />
              <StatCard label="审核异常" value={num(s.risk.abnormal)} icon={AlertTriangle} tone="warning" />
              <StatCard label="风险预警" value={num(s.risk.warnings)} icon={ShieldAlert} tone="danger" />
            </div>
          </Section>
          </div>

          <DashboardCharts />
        </>
      )
    }
  },
})

export default DashboardPage
