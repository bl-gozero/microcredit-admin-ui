import { defineComponent, shallowRef } from 'vue'
import { Save } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ActionDialog } from '@/components/admin/action-dialog'
import { Notice } from '@/components/admin/shared'
import { currencyDigits, feeConfig, products, recordData, runRecordAction } from '@/lib/page-data'
import { money } from '@/lib/format'

type Config = typeof feeConfig

const FIELDS: { key: keyof Config; label: string; suffix: string; group: string; help: string }[] = [
  { key: 'interestRate', label: '利息费率', suffix: '%', group: '借款费用（放款时扣除）', help: '按借款本金计算' },
  { key: 'serviceFeeRate', label: '服务费率', suffix: '%', group: '借款费用（放款时扣除）', help: '按借款本金计算' },
  { key: 'auditFeeRate', label: '审计费率', suffix: '%', group: '借款费用（放款时扣除）', help: '按借款本金计算' },
  { key: 'termDays', label: '借款周期', suffix: '天', group: '借款费用（放款时扣除）', help: '到期一次性归还本金' },
  { key: 'penaltyDailyRate', label: '罚息日费率', suffix: '%/天', group: '逾期费用', help: '按借款本金 × 逾期天数计算' },
  { key: 'liquidatedDailyRate', label: '每日违约金', suffix: '金额/天', group: '逾期费用', help: '每日金额 × 逾期天数' },
  { key: 'liquidatedCapRate', label: '违约金封顶', suffix: '金额', group: '逾期费用', help: '违约金累计达到上限后停止增加' },
]

export const FeeConfig = defineComponent({
  name: "FeeConfig",
  inheritAttrs: false,
  setup() {
    const cfgState = shallowRef<Config>(feeConfig)
    const setCfg = (next: typeof cfgState.value | ((previous: typeof cfgState.value) => typeof cfgState.value)) => {
      cfgState.value = typeof next === "function" ? next(cfgState.value) : next
    }
    const savedState = shallowRef<Config>(feeConfig)
    const setSaved = (next: typeof savedState.value | ((previous: typeof savedState.value) => typeof savedState.value)) => {
      savedState.value = typeof next === "function" ? next(savedState.value) : next
    }
    const principalState = shallowRef(1000)
    const setPrincipal = (next: typeof principalState.value | ((previous: typeof principalState.value) => typeof principalState.value)) => {
      principalState.value = typeof next === "function" ? next(principalState.value) : next
    }
    const overdueDaysState = shallowRef(3)
    const setOverdueDays = (next: typeof overdueDaysState.value | ((previous: typeof overdueDaysState.value) => typeof overdueDaysState.value)) => {
      overdueDaysState.value = typeof next === "function" ? next(overdueDaysState.value) : next
    }

    return () => {
      const cfg = cfgState.value
      const saved = savedState.value
      const principal = principalState.value
      const overdueDays = overdueDaysState.value

      const upfrontRate = cfg.interestRate + cfg.serviceFeeRate + cfg.auditFeeRate
      const upfront = (principal * upfrontRate) / 100
      const received = principal - upfront
      const penalty = (principal * cfg.penaltyDailyRate * overdueDays) / 100
      const liquidatedRaw = cfg.liquidatedDailyRate * overdueDays
      const liquidatedCap = cfg.liquidatedCapRate
      const liquidated = Math.min(liquidatedRaw, liquidatedCap)
      const dirty = JSON.stringify(cfg) !== JSON.stringify(saved)
      const active = products.find(product=>product.status==='已上线')
      const groups = [...new Set(FIELDS.map((f) => f.group))]

      return (
        <div class="grid gap-4 lg:grid-cols-[1fr_380px]">
          <Card>
            <CardHeader>
              <CardTitle class="text-sm">费用规则配置</CardTitle>
              <CardDescription class="text-xs">{active ? `当前产品：${active.name}。费用修改仅对新申请生效。` : '暂无已上线产品。'}</CardDescription>
            </CardHeader>
            <CardContent class="flex flex-col gap-5">
              {groups.map((g) => (
                <fieldset key={g} class="flex flex-col gap-3">
                  <legend class="mb-2 text-xs font-semibold text-muted-foreground">{g}</legend>
                  <div class="grid gap-3 sm:grid-cols-2">
                    {FIELDS.filter((f) => f.group === g).map((f) => (
                      <div key={f.key} class="flex flex-col gap-1.5">
                        <Label for={`fee-${f.key}`}>{f.label}</Label>
                        <div class="flex items-center gap-2">
                          <Input
                            id={`fee-${f.key}`}
                            type="number"
                            min={0}
                            step={f.key === 'termDays' ? 1 : 0.01} disabled={['termDays','penaltyDailyRate'].includes(f.key)}
                            value={cfg[f.key]}
                            onValueChange={(value: string) => setCfg({ ...cfg, [f.key]: Number(value) })}
                            class="tabular-nums"
                          />
                          <span class="w-16 shrink-0 text-xs text-muted-foreground">{f.suffix}</span>
                        </div>
                        <p class="text-xs text-muted-foreground">{f.help}</p>
                      </div>
                    ))}
                  </div>
                </fieldset>
              ))}
              <Notice>提前还款规则：用户可在到期前提前还款，费用标准与正常还款一致，不额外收取提前还款手续费。</Notice>
              <div class="flex items-center justify-end gap-2">
                {dirty ? <span class="text-xs text-[oklch(0.5_0.12_60)]">有未保存的修改</span> : null}
                <Button variant="outline" disabled={!dirty} onClick={() => setCfg(saved)}>
                  重置
                </Button>
                <ActionDialog
                  trigger={
                    <Button disabled={!dirty||!active}>
                      <Save data-icon="inline-start" /> 保存配置
                    </Button>
                  }
                  title="确认修改费用规则"
                  description={`借款费用合计 ${upfrontRate}%，罚息 ${cfg.penaltyDailyRate}%/天，每日违约金 ${money(cfg.liquidatedDailyRate)}（封顶 ${money(cfg.liquidatedCapRate)}）。`}
                  requireReason
                  reasonLabel="修改原因"
                  onConfirm={async (reason:string) => {
                    if(!active)throw new Error('暂无已上线产品')
                    const unit=10**currencyDigits(String(recordData('products',active.id)?.data.currency??'USD'))
                    await runRecordAction('products',active.id,'fees',reason,{fees:{
                      interestBps:Math.round(cfg.interestRate*100),serviceBps:Math.round(cfg.serviceFeeRate*100),
                      auditBps:Math.round(cfg.auditFeeRate*100),penaltyDaily:Math.round(cfg.liquidatedDailyRate*unit),
                      penaltyCap:Math.round(cfg.liquidatedCapRate*unit),
                    }})
                    setSaved({...cfg})
                  }}
                />
              </div>
            </CardContent>
          </Card>

          <Card class="h-fit lg:sticky lg:top-20">
            <CardHeader>
              <CardTitle class="text-sm">费用试算</CardTitle>
              <CardDescription class="text-xs">按当前配置实时计算</CardDescription>
            </CardHeader>
            <CardContent class="flex flex-col gap-4 text-sm">
              <div class="grid grid-cols-2 gap-3">
                <div class="flex flex-col gap-1.5">
                  <Label for="calc-principal">借款本金</Label>
                  <Input id="calc-principal" type="number" min={0} step={100} value={principal} onValueChange={(value: string) => setPrincipal(Number(value))} />
                </div>
                <div class="flex flex-col gap-1.5">
                  <Label for="calc-days">逾期天数</Label>
                  <Input id="calc-days" type="number" min={0} value={overdueDays} onValueChange={(value: string) => setOverdueDays(Number(value))} />
                </div>
              </div>
              <dl class="flex flex-col gap-2">
                {[
                  ['利息', (principal * cfg.interestRate) / 100],
                  ['服务费', (principal * cfg.serviceFeeRate) / 100],
                  ['审计费', (principal * cfg.auditFeeRate) / 100],
                ].map(([k, v]) => (
                  <div key={k as string} class="flex justify-between">
                    <dt class="text-muted-foreground">{k}</dt>
                    <dd class="tabular-nums">{money(v as number)}</dd>
                  </div>
                ))}
                <div class="flex justify-between font-medium">
                  <dt>放款时扣除合计（{upfrontRate}%）</dt>
                  <dd class="tabular-nums">- {money(upfront)}</dd>
                </div>
                <div class="flex justify-between rounded-md bg-primary/10 px-2 py-1.5 font-semibold text-primary">
                  <dt>用户实际到账</dt>
                  <dd class="tabular-nums">{money(received)}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-muted-foreground">{cfg.termDays} 天后应还本金</dt>
                  <dd class="tabular-nums">{money(principal)}</dd>
                </div>
              </dl>
              <Separator />
              <dl class="flex flex-col gap-2">
                <div class="flex justify-between">
                  <dt class="text-muted-foreground">罚息（{overdueDays} 天）</dt>
                  <dd class="tabular-nums">{money(penalty)}</dd>
                </div>
                <div class="flex justify-between">
                  <dt class="text-muted-foreground">违约金{liquidatedRaw > liquidatedCap ? '（已封顶）' : ''}</dt>
                  <dd class="tabular-nums">{money(liquidated)}</dd>
                </div>
                <div class="flex justify-between font-semibold text-destructive">
                  <dt>逾期应还合计</dt>
                  <dd class="tabular-nums">{money(principal + penalty + liquidated)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      )
    }
  },
})
