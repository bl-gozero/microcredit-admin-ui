import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight text-balance">{title}</h1>
        {description ? <p className="text-sm text-muted-foreground text-pretty">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const toneClass: Record<Tone, string> = {
  success: 'bg-success/10 text-success ring-success/20',
  warning: 'bg-warning/15 text-[oklch(0.5_0.12_60)] ring-warning/30',
  danger: 'bg-destructive/10 text-destructive ring-destructive/20',
  info: 'bg-primary/10 text-primary ring-primary/20',
  neutral: 'bg-muted text-muted-foreground ring-border',
}

const statusTone: Record<string, Tone> = {}
const assign = (tone: Tone, list: string[]) => list.forEach((s) => (statusTone[s] = tone))
assign('success', ['正常', '已认证', '审核通过', '通过', '已上线', '放款成功', '已还款', '已结清', '已签署', '已启用', '已审核', '成功', '发送成功', '已解决', '已发布', '已放行', '一致', '收入'])
assign('warning', ['审核中', '待审核', '待补充资料', '待签署合同', '待签署', '谷歌授权', '放款处理中', '处理中', '待放款', '待还款', '部分还款', '受限', '注销中', '人工复核', '待复核', '复核中', '待处理', '发送中', '协商中', '已提醒', '逾期初期', '待发布', '中', '还款中'])
assign('danger', ['认证失败', '审核失败', '审核未通过', '未通过', '放款失败', '还款失败', '已逾期', '逾期中期', '封顶', '已锁机', '失败', '发送失败', '已拒绝', '高', '姓名不一致', '证件号模糊', '支出'])
assign('info', ['已提交', '已退款', '草稿', '审核中 ', '低'])
assign('neutral', ['未认证', '无贷款', '已取消', '已下线', '已停用', '已关闭', '—'])

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = statusTone[status] ?? 'neutral'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        toneClass[tone],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'info',
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon?: LucideIcon
  tone?: Tone
}) {
  return (
    <Card size="sm">
      <CardContent className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="truncate text-xl font-semibold tabular-nums">{value}</p>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {Icon ? (
          <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-md ring-1 ring-inset', toneClass[tone])}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
        ) : null}
      </CardContent>
    </Card>
  )
}

export function InfoGrid({ items, cols = 2 }: { items: { label: string; value: ReactNode }[]; cols?: 2 | 3 | 4 }) {
  return (
    <dl
      className={cn(
        'grid gap-x-6 gap-y-3 text-sm',
        cols === 2 && 'sm:grid-cols-2',
        cols === 3 && 'sm:grid-cols-2 lg:grid-cols-3',
        cols === 4 && 'sm:grid-cols-2 lg:grid-cols-4',
      )}
    >
      {items.map((it) => (
        <div key={it.label} className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{it.label}</dt>
          <dd className="font-medium break-words">{it.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: Tone }) {
  return (
    <div role="note" className={cn('rounded-md px-3 py-2 text-sm ring-1 ring-inset', toneClass[tone])}>
      {children}
    </div>
  )
}
