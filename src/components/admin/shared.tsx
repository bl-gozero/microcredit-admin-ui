import { defineComponent, h, type VNodeChild, type Component } from 'vue'
import { ElTag } from 'element-plus'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export const PageHeader = defineComponent({
  name: "PageHeader",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({ title, description, actions }: { title: string; description?: string; actions?: VNodeChild }) {
      return (
        <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div class="flex flex-col gap-1">
            <h1 class="text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-[1.75rem]">{title}</h1>
            {description ? <p class="text-sm text-muted-foreground text-pretty">{description}</p> : null}
          </div>
          {actions ? <div class="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      )
    }
    return () => render(attrs as never)
  },
})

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
assign('success', ['已激活', '未锁机', '已解锁', '已解除管控'])
assign('info', ['激活中', '管控中'])
assign('danger', ['激活失败', '管控失败', '管控被拒绝'])
assign('success', ['正常', '已认证', '审核通过', '通过', '已上线', '放款成功', '已还款', '已结清', '已签署', '已启用', '已审核', '成功', '发送成功', '已解决', '已发布', '已放行', '一致', '收入'])
assign('warning', ['审核中', '待审核', '待补充资料', '待签署合同', '待签署', '谷歌授权', '放款处理中', '处理中', '待放款', '待还款', '部分还款', '受限', '注销中', '人工复核', '待复核', '复核中', '待处理', '发送中', '协商中', '已提醒', '逾期初期', '待发布', '中', '还款中'])
assign('danger', ['认证失败', '审核失败', '审核未通过', '未通过', '放款失败', '还款失败', '已逾期', '逾期中期', '封顶', '已锁机', '失败', '发送失败', '已拒绝', '高', '姓名不一致', '证件号模糊', '支出'])
assign('info', ['已提交', '已退款', '草稿', '审核中 ', '低'])
assign('neutral', ['未认证', '无贷款', '已取消', '已下线', '已停用', '已关闭', '已注销', '—'])

export const StatusBadge = defineComponent({
  name: "StatusBadge",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({ status, class: className }: { status: string; class?: string }) {
      const tone = statusTone[status] ?? 'neutral'
      const type = tone === 'neutral' ? 'info' : tone === 'info' ? 'primary' : tone
      return <ElTag class={className} effect="plain" size="small" type={type}>{status}</ElTag>
    }
    return () => render(attrs as never)
  },
})

export const StatCard = defineComponent({
  name: "StatCard",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'info',
}: {
  label: string
  value: VNodeChild
  hint?: VNodeChild
  icon?: Component
  tone?: Tone
}) {
      return (
        <Card size="sm">
          <CardContent class="flex items-start justify-between gap-3">
            <div class="flex min-w-0 flex-col gap-1">
              <p class="text-xs text-muted-foreground">{label}</p>
              <p class="text-xl leading-tight font-semibold tracking-tight tabular-nums">{value}</p>
              {hint ? <p class="text-xs text-muted-foreground">{hint}</p> : null}
            </div>
            {Icon ? (
              <span class={cn('flex size-9 shrink-0 items-center justify-center rounded-md ring-1 ring-inset', toneClass[tone])}>
                {h(Icon, { class: 'size-4', 'aria-hidden': 'true' })}
              </span>
            ) : null}
          </CardContent>
        </Card>
      )
    }
    return () => render(attrs as never)
  },
})

export const InfoGrid = defineComponent({
  name: "InfoGrid",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({ items, cols = 2 }: { items: { label: string; value: VNodeChild }[]; cols?: 2 | 3 | 4 }) {
      return (
        <dl
          class={cn(
            'grid gap-x-6 gap-y-3 text-sm',
            cols === 2 && 'sm:grid-cols-2',
            cols === 3 && 'sm:grid-cols-2 lg:grid-cols-3',
            cols === 4 && 'sm:grid-cols-2 lg:grid-cols-4',
          )}
        >
          {items.map((it) => (
            <div key={it.label} class="flex flex-col gap-0.5">
              <dt class="text-xs text-muted-foreground">{it.label}</dt>
              <dd class="font-medium break-words">{it.value}</dd>
            </div>
          ))}
        </dl>
      )
    }
    return () => render(attrs as never)
  },
})

export const Notice = defineComponent({
  name: "Notice",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    function render({ children, tone = 'info' }: { children: VNodeChild; tone?: Tone }) {
      return (
        <div role="note" class={cn('rounded-md px-3 py-2 text-sm ring-1 ring-inset', toneClass[tone])}>
          {children}
        </div>
      )
    }
    return () => render({ ...attrs, children: slots.default?.() } as never)
  },
})
