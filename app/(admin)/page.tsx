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
} from 'lucide-react'
import { PageHeader, StatCard } from '@/components/admin/shared'
import { DashboardCharts } from '@/components/modules/dashboard-charts'
import { RangeFilter } from '@/components/modules/range-filter'
import { dashboardStats as s } from '@/lib/mock-data'
import { compactMoney, num } from '@/lib/format'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`sec-${title}`} className="flex flex-col gap-3">
      <h2 id={`sec-${title}`} className="text-sm font-semibold text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  )
}

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="数据总览" description="实时经营数据看板，所有指标均标注统计口径。" actions={<RangeFilter />} />

      <Section title="用户数据">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          <StatCard label="用户总数" value={num(s.users.total)} icon={Users} />
          <StatCard label="今日新增" value={num(s.users.today)} icon={UserPlus} tone="success" />
          <StatCard label="本周新增" value={num(s.users.week)} />
          <StatCard label="本月新增" value={num(s.users.month)} />
          <StatCard label="实名认证人数" value={num(s.users.verifying)} hint="已提交认证" />
          <StatCard label="已完成认证" value={num(s.users.verified)} icon={BadgeCheck} tone="success" />
          <StatCard label="账户受限" value={num(s.users.restricted)} icon={UserX} tone="danger" />
        </div>
      </Section>

      <Section title="贷款数据">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <StatCard label="贷款申请总数" value={num(s.loans.total)} icon={FileInput} />
          <StatCard label="今日申请" value={num(s.loans.today)} />
          <StatCard label="待审核" value={num(s.loans.pending)} icon={Clock} tone="warning" />
          <StatCard label="审核通过" value={num(s.loans.approved)} icon={CheckCircle2} tone="success" />
          <StatCard label="审核未通过" value={num(s.loans.rejected)} icon={XCircle} tone="danger" />
          <StatCard label="已放款" value={num(s.loans.disbursed)} icon={Banknote} tone="success" />
        </div>
      </Section>

      <Section title="资金数据">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          <StatCard label="累计放款金额" value={compactMoney(s.funds.totalDisbursed)} icon={Banknote} />
          <StatCard label="今日放款金额" value={compactMoney(s.funds.todayDisbursed)} />
          <StatCard label="本月放款金额" value={compactMoney(s.funds.monthDisbursed)} />
          <StatCard label="累计回款金额" value={compactMoney(s.funds.totalRepaid)} icon={Wallet} tone="success" />
          <StatCard label="今日回款金额" value={compactMoney(s.funds.todayRepaid)} />
          <StatCard label="待回收本金" value={compactMoney(s.funds.outstandingPrincipal)} icon={PiggyBank} tone="warning" />
          <StatCard label="当前贷款余额" value={compactMoney(s.funds.balance)} />
        </div>
      </Section>

      <Section title="风险数据">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <StatCard label="当前逾期笔数" value={num(s.risk.overdueCount)} icon={AlarmClock} tone="danger" />
          <StatCard label="当前逾期金额" value={compactMoney(s.risk.overdueAmount)} tone="danger" />
          <StatCard label="逾期率" value={`${s.risk.overdueRate}%`} icon={TrendingDown} tone="warning" hint="逾期本金 ÷ 在贷本金" />
          <StatCard label="审核异常" value={num(s.risk.abnormal)} icon={AlertTriangle} tone="warning" />
          <StatCard label="风险预警" value={num(s.risk.warnings)} icon={ShieldAlert} tone="danger" />
        </div>
      </Section>

      <DashboardCharts />
    </>
  )
}
