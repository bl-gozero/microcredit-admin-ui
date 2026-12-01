'use client'

import { useState } from 'react'
import { Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ActionDialog } from '@/components/admin/action-dialog'
import { Notice } from '@/components/admin/shared'
import { feeConfig } from '@/lib/mock-data'
import { money } from '@/lib/format'

type Config = typeof feeConfig

const FIELDS: { key: keyof Config; label: string; suffix: string; group: string; help: string }[] = [
  { key: 'interestRate', label: '利息费率', suffix: '%', group: '借款费用（放款时扣除）', help: '按借款本金计算' },
  { key: 'serviceFeeRate', label: '服务费率', suffix: '%', group: '借款费用（放款时扣除）', help: '按借款本金计算' },
  { key: 'auditFeeRate', label: '审计费率', suffix: '%', group: '借款费用（放款时扣除）', help: '按借款本金计算' },
  { key: 'termDays', label: '借款周期', suffix: '天', group: '借款费用（放款时扣除）', help: '到期一次性归还本金' },
  { key: 'penaltyDailyRate', label: '罚息日费率', suffix: '%/天', group: '逾期费用', help: '按借款本金 × 逾期天数计算' },
  { key: 'liquidatedDailyRate', label: '违约金日费率', suffix: '%/天', group: '逾期费用', help: '按借款本金 × 逾期天数计算' },
  { key: 'liquidatedCapRate', label: '违约金封顶', suffix: '% 本金', group: '逾期费用', help: '违约金累计达到上限后停止增加' },
]

export function FeeConfig() {
  const [cfg, setCfg] = useState<Config>(feeConfig)
  const [saved, setSaved] = useState<Config>(feeConfig)
  const [principal, setPrincipal] = useState(1000)
  const [overdueDays, setOverdueDays] = useState(3)

  const upfrontRate = cfg.interestRate + cfg.serviceFeeRate + cfg.auditFeeRate
  const upfront = (principal * upfrontRate) / 100
  const received = principal - upfront
  const penalty = (principal * cfg.penaltyDailyRate * overdueDays) / 100
  const liquidatedRaw = (principal * cfg.liquidatedDailyRate * overdueDays) / 100
  const liquidatedCap = (principal * cfg.liquidatedCapRate) / 100
  const liquidated = Math.min(liquidatedRaw, liquidatedCap)
  const dirty = JSON.stringify(cfg) !== JSON.stringify(saved)
  const groups = [...new Set(FIELDS.map((f) => f.group))]

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">费用规则配置</CardTitle>
          <CardDescription className="text-xs">修改需二次确认并记录至操作日志，仅对新申请的借款生效。</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {groups.map((g) => (
            <fieldset key={g} className="flex flex-col gap-3">
              <legend className="mb-2 text-xs font-semibold text-muted-foreground">{g}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {FIELDS.filter((f) => f.group === g).map((f) => (
                  <div key={f.key} className="flex flex-col gap-1.5">
                    <Label htmlFor={`fee-${f.key}`}>{f.label}</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id={`fee-${f.key}`}
                        type="number"
                        min={0}
                        step={f.key === 'termDays' ? 1 : 0.5}
                        value={cfg[f.key]}
                        onChange={(e) => setCfg({ ...cfg, [f.key]: Number(e.target.value) })}
                        className="tabular-nums"
                      />
                      <span className="w-16 shrink-0 text-xs text-muted-foreground">{f.suffix}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{f.help}</p>
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          <Notice>提前还款规则：用户可在到期前提前还款，费用标准与正常还款一致，不额外收取提前还款手续费。</Notice>
          <div className="flex items-center justify-end gap-2">
            {dirty ? <span className="text-xs text-[oklch(0.5_0.12_60)]">有未保存的修改</span> : null}
            <Button variant="outline" disabled={!dirty} onClick={() => setCfg(saved)}>
              重置
            </Button>
            <ActionDialog
              trigger={
                <Button disabled={!dirty}>
                  <Save data-icon="inline-start" /> 保存配置
                </Button>
              }
              title="确认修改费用规则"
              description={`借款费用合计 ${upfrontRate}%，罚息 ${cfg.penaltyDailyRate}%/天，违约金 ${cfg.liquidatedDailyRate}%/天（封顶 ${cfg.liquidatedCapRate}%）。`}
              requireReason
              reasonLabel="修改原因"
              onConfirm={() => setSaved(cfg)}
            />
          </div>
        </CardContent>
      </Card>

      <Card className="h-fit lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle className="text-sm">费用试算</CardTitle>
          <CardDescription className="text-xs">按当前配置实时计算</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="calc-principal">借款本金</Label>
              <Input id="calc-principal" type="number" min={0} step={100} value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="calc-days">逾期天数</Label>
              <Input id="calc-days" type="number" min={0} value={overdueDays} onChange={(e) => setOverdueDays(Number(e.target.value))} />
            </div>
          </div>
          <dl className="flex flex-col gap-2">
            {[
              ['利息', (principal * cfg.interestRate) / 100],
              ['服务费', (principal * cfg.serviceFeeRate) / 100],
              ['审计费', (principal * cfg.auditFeeRate) / 100],
            ].map(([k, v]) => (
              <div key={k as string} className="flex justify-between">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="tabular-nums">{money(v as number)}</dd>
              </div>
            ))}
            <div className="flex justify-between font-medium">
              <dt>放款时扣除合计（{upfrontRate}%）</dt>
              <dd className="tabular-nums">- {money(upfront)}</dd>
            </div>
            <div className="flex justify-between rounded-md bg-primary/10 px-2 py-1.5 font-semibold text-primary">
              <dt>用户实际到账</dt>
              <dd className="tabular-nums">{money(received)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{cfg.termDays} 天后应还本金</dt>
              <dd className="tabular-nums">{money(principal)}</dd>
            </div>
          </dl>
          <Separator />
          <dl className="flex flex-col gap-2">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">罚息（{overdueDays} 天）</dt>
              <dd className="tabular-nums">{money(penalty)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">违约金{liquidatedRaw > liquidatedCap ? '（已封顶）' : ''}</dt>
              <dd className="tabular-nums">{money(liquidated)}</dd>
            </div>
            <div className="flex justify-between font-semibold text-destructive">
              <dt>逾期应还合计</dt>
              <dd className="tabular-nums">{money(principal + penalty + liquidated)}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}
