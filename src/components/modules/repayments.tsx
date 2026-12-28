import { defineComponent, ref, shallowRef } from 'vue'
import { ElMessage } from 'element-plus'
import { Copy, Search } from 'lucide-vue-next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { repayments } from '@/lib/page-data'
import { money } from '@/lib/format'
import { apiData, canOperatePage } from '@/lib/admin-auth'
import { formatAdminTime, formatAdminUnixSeconds } from '@/lib/admin-time'

type R = (typeof repayments)[number]
const numberSearchKeys: (keyof R)[] = ['loanId','repaymentCode','txId']

type RepaymentAmounts = { billMinor: number; overdueMinor: number; penaltyMinor: number }

type PendingPayment = {
  paymentOrderNo: string
  providerOrderNo?: string
  kind: 'extension' | 'repayment' | 'negotiated'
  status: string
  amountMinor: number
  createdAt: string
  notifiedAt?: string
  checkoutUrl?: string
}

type NegotiatedOrder = {
  id: number
  code: string
  status: string
  applicationMinor?: number
  disbursedMinor?: number
  dueUnix?: number
  dueMinor?: number
  dueAmounts?: RepaymentAmounts
  blockedReason?: string
  detailWarnings?: string[]
  pendingPayments?: PendingPayment[]
  extensions?: { extensionNumber: number; dueUnix: number; nextDueUnix: number; totalMinor: number }[]
  wallets?: { revision: string; institution: string; maskedNumber: string; original: boolean }[]
  unlockStatus?: 'pending' | 'confirmed'
  payment?: {
    paymentStatus: string
    paymentOrderNo: string
    checkoutUrl?: string
    originalDueMinor?: number
    originalAmounts?: RepaymentAmounts
    negotiatedMinor?: number
    receivedMinor?: number
    waivedMinor?: number
  }
}

const paymentStatus: Record<string, string> = {
  pending: '待支付',
  failed: '支付失败',
  review: '待人工核对',
  succeeded: '支付成功',
}

const paymentKind = { extension: '展期', repayment: '普通还款', negotiated: '协商还款' }

const NegotiatedRepayment = defineComponent({
  setup() {
    const code = ref('')
    const amount = ref('')
    const walletRevision = ref('')
    const order = shallowRef<NegotiatedOrder>()
    const busy = ref(false)
    const error = ref('')
    const notice = ref('')
    const path = 'repayments/negotiated'

    function load(applicationCode: string) {
      return apiData<NegotiatedOrder>(`${path}?code=${encodeURIComponent(applicationCode)}`)
    }

    async function perform(action: () => Promise<void>) {
      if (busy.value) return
      busy.value = true
      error.value = ''
      notice.value = ''
      try {
        await action()
      } catch (e) {
        error.value = e instanceof Error ? e.message : '操作失败，请稍后再试'
      } finally {
        busy.value = false
      }
    }

    function search() {
      return perform(async () => {
        const applicationCode = code.value.trim()
        if (!applicationCode) throw new Error('请输入申请编号')
        order.value = undefined
        amount.value = ''
        walletRevision.value = ''
        order.value = await load(applicationCode)
      })
    }

    function create(current: NegotiatedOrder) {
      return perform(async () => {
        if (!walletRevision.value) throw new Error('请选择客户的支付钱包')
        const value = amount.value.trim()
        const amountMinor = Math.round(Number(value) * 100)
        if (!/^\d+(\.\d{1,2})?$/.test(value) || !Number.isSafeInteger(amountMinor) ||
          amountMinor <= 0 || amountMinor >= (current.dueMinor ?? 0)) {
          throw new Error('请输入大于 0、小于当前应还的金额，最多两位小数')
        }
        let submitError: unknown
        let payment: NegotiatedOrder['payment']
        try {
          payment = await apiData<NonNullable<NegotiatedOrder['payment']>>(
            `${path}/${current.id}`, 'POST', { amountMinor, walletRevision: walletRevision.value },
          )
        } catch (e) {
          submitError = e
        }
        try {
          order.value = await load(current.code)
        } catch {
          order.value = { ...current, payment: payment ?? current.payment, blockedReason: '支付单状态待确认，请重新查询订单' }
          throw new Error('已尝试提交，订单详情暂未刷新。请重新查询订单再操作。')
        }
        const active = order.value.pendingPayments
        if (submitError && !active?.length) throw submitError
        if (payment?.paymentStatus === 'failed') {
          notice.value = '支付单创建失败，请确认状态后再发起'
        } else if (active?.some(item => item.checkoutUrl)) {
          notice.value = '已查到待处理支付单和链接'
        } else if (active?.length) {
          notice.value = '已有待处理支付单，链接尚未返回，请稍后查询'
        }
      })
    }

    function refresh(current: NegotiatedOrder, payment: PendingPayment) {
      return perform(async () => {
        try {
          if (payment.status === 'pending' && canOperatePage('/repayments')) {
            await apiData(`${path}/${current.id}/status`, 'POST', { orderNo: payment.paymentOrderNo })
          }
        } finally {
          const refreshed = await load(current.code)
          if (!refreshed.wallets?.some(wallet => wallet.revision === walletRevision.value)) {
            walletRevision.value = ''
          }
          order.value = refreshed
        }
      })
    }

    async function copy(link: string) {
      try {
        await navigator.clipboard.writeText(link)
        ElMessage.success('复制成功')
      } catch {
        ElMessage.warning('请选中支付链接并手动复制')
      }
    }

    return () => {
      const current = order.value
      const payment = current?.payment
      const pendingPayments = current?.pendingPayments
      const blocked = pendingPayments ? pendingPayments.length > 0 : payment?.paymentStatus === 'pending' || payment?.paymentStatus === 'review'
      const canWrite = canOperatePage('/repayments')
      const detailsAvailable = current?.applicationMinor !== undefined
      const blockedReason = !canWrite ? '当前账号没有发起协商还款的权限'
        : blocked ? ''
        : !detailsAvailable ? '当前 API 未返回钱包和应还明细'
        : current?.blockedReason || (!current?.wallets?.length ? '客户没有可用的已绑定钱包' : '')
      const createDisabled = busy.value || blocked || !!blockedReason
      const format = (minor?: number) => minor === undefined ? '—' : money(minor / 100)
      const frozen = payment?.paymentStatus !== 'failed' ? payment?.originalAmounts : undefined
      const dueAmounts = frozen ?? current?.dueAmounts
      const paidOriginalDue = payment?.paymentStatus === 'succeeded' ? payment.originalDueMinor : undefined
      const originalDue = frozen ? payment?.originalDueMinor
        : current?.status === 'settled' ? paidOriginalDue : current?.dueMinor
      const details = [
        { label: '申请金额', value: format(current?.applicationMinor) },
        { label: '实际放款金额', value: format(current?.disbursedMinor) },
        { label: '当前到期日期', value: formatAdminUnixSeconds(current?.dueUnix ?? 0) },
      ]
      const amounts = [
        { label: '未结清账单金额', value: dueAmounts?.billMinor },
        { label: '罚息', value: dueAmounts?.overdueMinor },
        { label: '违约金', value: dueAmounts?.penaltyMinor },
      ]
      const received = [
        { label: '实收', value: payment?.receivedMinor },
        { label: '减免', value: payment?.waivedMinor },
        { label: '剩余应还', value: payment?.waivedMinor === undefined ? undefined : current?.dueMinor ?? 0 },
      ]
      return (
        <section class="grid w-full max-w-5xl gap-4">
          <form class="grid items-end gap-3 rounded-xl border bg-card p-4 sm:grid-cols-[minmax(0,16rem)_auto] sm:justify-start sm:p-5"
            onSubmit={(event: Event) => { event.preventDefault(); void search() }}>
            <label class="grid min-w-0 max-w-64 gap-2 text-sm font-medium">
              申请编号
              <Input class="w-full" size="large" placeholder="输入完整申请编号" value={code.value}
                onValueChange={(value: string) => { code.value = value }} disabled={busy.value} />
            </label>
            <Button nativeType="submit" size="lg" class="justify-self-start" disabled={busy.value}>
              <Search aria-hidden="true" />{busy.value && !current ? '查询中…' : '查询订单'}
            </Button>
          </form>
          {error.value && <p role="alert" class="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error.value}</p>}
          {current && <div class="grid gap-4 rounded-xl border bg-card p-4 sm:p-5">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="min-w-0">
                <h3 class="text-sm font-semibold">订单详情</h3>
                <p class="mt-1 break-all font-mono text-xs text-muted-foreground">{current.code}</p>
              </div>
              <Badge class={current.status === 'settled' ? 'border-transparent bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}>
                {current.status === 'settled' ? '已结清' : current.status === 'funded' ? '待还款' : '暂不可发起协商还款'}
              </Badge>
            </div>
            {!detailsAvailable && <p role="status" class="rounded-lg border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
              当前 API 未返回完整订单明细。请核对后台连接的 API 是否已更新。
            </p>}
            {!!current.detailWarnings?.length && <ul role="status" class="grid gap-1 rounded-lg border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">
              {current.detailWarnings.map(warning => <li key={warning}>{warning}</li>)}
            </ul>}
            <section class="grid gap-3 rounded-xl border bg-primary/5 p-4 sm:grid-cols-[minmax(9rem,1fr)_minmax(0,2fr)] sm:items-center">
              <div>
                <h4 class="text-sm font-medium text-muted-foreground">{frozen ? '下单时原应还总额' : '原应还总额'}</h4>
                <p class="mt-1 text-2xl font-semibold tabular-nums text-primary sm:text-3xl">{format(originalDue)}</p>
              </div>
              {dueAmounts && (current.status !== 'settled' || frozen) ? <dl class="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {amounts.map(({ label, value }) => <div key={label} class="rounded-lg bg-card px-3 py-2">
                  <dt class="text-xs text-muted-foreground">{label}</dt>
                  <dd class="mt-1 break-words text-base font-semibold tabular-nums">{format(value)}</dd>
                </div>)}
              </dl> : <p class="text-sm text-muted-foreground">暂无应还金额明细</p>}
            </section>
            <dl class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {details.map(({ label, value }) =>
                <div key={label} class="rounded-lg border bg-muted/40 px-3 py-2.5">
                  <dt class="text-xs text-muted-foreground">{label}</dt>
                  <dd class="mt-1 break-words text-base font-semibold tabular-nums">{value}</dd>
                </div>)}
            </dl>
            <section class="grid gap-2">
              <h4 class="text-sm font-semibold">展期情况</h4>
              {current.extensions?.length
                ? <ul class="grid gap-2 text-sm">
                  {current.extensions.map(extension => <li key={extension.extensionNumber}
                    class="grid gap-1 rounded-lg border bg-muted/40 px-3 py-2.5 sm:grid-cols-2">
                    <span class="font-medium">第 {extension.extensionNumber} 次展期</span>
                    <span>已付展期金额 {format(extension.totalMinor)}</span>
                    <span>展期前到期 {formatAdminUnixSeconds(extension.dueUnix)}</span>
                    <span>展期后到期 {formatAdminUnixSeconds(extension.nextDueUnix)}</span>
                  </li>)}
                </ul>
                : <p class="text-sm text-muted-foreground">{current.extensions ? '无展期记录' : '暂无展期明细'}</p>}
            </section>
            {(received.some(({ value }) => value !== undefined) || current.unlockStatus) && <dl class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {received.map(({ label, value }) => value === undefined ? null :
                <div key={label} class="rounded-lg border bg-muted/40 px-3 py-2.5">
                  <dt class="text-xs text-muted-foreground">{label}</dt>
                  <dd class="mt-1 break-words text-base font-semibold tabular-nums">{format(value)}</dd>
                </div>)}
              {current.unlockStatus && <div class="rounded-lg border bg-muted/40 px-3 py-2.5">
                <dt class="text-xs text-muted-foreground">设备状态</dt>
                <dd class="mt-1 text-sm font-medium">{current.unlockStatus === 'confirmed' ? '已解锁' : '解锁待确认'}</dd>
              </div>}
            </dl>}
            {pendingPayments?.length === 0 ? <section class="grid gap-3 border-t pt-4">
              <h4 class="text-sm font-semibold">发起协商还款</h4>
              {blockedReason && <p class="rounded-lg border bg-muted/40 px-3 py-2.5 text-sm text-muted-foreground">{blockedReason}</p>}
              <form class="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,19rem)_minmax(0,12rem)_auto] lg:justify-start"
                onSubmit={(event: Event) => { event.preventDefault(); void create(current) }}>
                <label class="grid min-w-0 gap-2 text-sm font-medium">
                  支付钱包
                  <select class="h-10 min-w-0 rounded-md border bg-background px-2 text-sm" value={walletRevision.value}
                    disabled={createDisabled}
                    onChange={(event: Event) => { walletRevision.value = (event.target as HTMLSelectElement).value }}>
                    <option value="" disabled>请选择客户已绑定的钱包</option>
                    {current.wallets?.map(wallet => <option key={wallet.revision} value={wallet.revision}>
                      {wallet.institution} {wallet.maskedNumber}{wallet.original ? '（原申请钱包）' : ''}
                    </option>)}
                  </select>
                </label>
                <label class="grid min-w-0 gap-2 text-sm font-medium">
                  协商金额
                  <Input size="large" value={amount.value} onValueChange={(value: string) => { amount.value = value }}
                    inputmode="decimal" placeholder="输入协商金额" disabled={createDisabled} />
                </label>
                <Button nativeType="submit" size="lg" class="min-w-40" disabled={createDisabled || !walletRevision.value}>生成支付链接</Button>
              </form>
            </section> : <section class="grid gap-3 border-t pt-4">
              <h4 class="text-sm font-semibold">待处理的还款或展期订单</h4>
              {pendingPayments?.length
                ? pendingPayments.map(item => <div key={item.paymentOrderNo} class="grid gap-3 rounded-lg border bg-muted/40 p-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="font-medium">{paymentKind[item.kind]}</span>
                      <Badge>{paymentStatus[item.status] ?? '处理中'}</Badge>
                    </div>
                    <dl class="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                      <div><dt class="text-muted-foreground">申请单号</dt><dd class="break-all font-mono">{current.code}</dd></div>
                      <div><dt class="text-muted-foreground">支付单号</dt><dd class="break-all font-mono">{item.paymentOrderNo}</dd></div>
                      <div><dt class="text-muted-foreground">第三方单号</dt><dd class="break-all font-mono">{item.providerOrderNo || '—'}</dd></div>
                      <div><dt class="text-muted-foreground">金额</dt><dd class="font-medium tabular-nums">{format(item.amountMinor)}</dd></div>
                      <div><dt class="text-muted-foreground">创建时间</dt><dd>{formatAdminTime(item.createdAt)}</dd></div>
                      <div><dt class="text-muted-foreground">第三方通知时间</dt><dd>{item.notifiedAt ? formatAdminTime(item.notifiedAt) : '未记录'}</dd></div>
                    </dl>
                    {item.checkoutUrl && <div class="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <label class="grid min-w-0 gap-1 text-sm">
                        支付链接
                        <Input class="w-full font-mono" value={item.checkoutUrl} readonly />
                      </label>
                      <Button nativeType="button" variant="outline" onClick={() => void copy(item.checkoutUrl ?? '')}><Copy aria-hidden="true" />复制链接</Button>
                    </div>}
                    <Button class="justify-self-start" nativeType="button" variant="outline" disabled={busy.value}
                      onClick={() => void refresh(current, item)}>查询支付状态</Button>
                  </div>)
                : <p class="text-sm text-muted-foreground">暂未读取到待处理支付订单</p>}
              {!!pendingPayments?.length && <p class="text-xs text-muted-foreground">已有待处理订单，请等旧单确认失败或失效后再发起。</p>}
            </section>}
            {notice.value && <p role="status" class="rounded-lg bg-muted/60 px-3 py-2.5 text-sm">{notice.value}</p>}
          </div>}
        </section>
      )
    }
  },
})

export const RepaymentsModule = defineComponent({
  name: "RepaymentsModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(repayments)

    return () => {
      const rows = rowsState.value

      const base: Column<R>[] = [
        { key: 'loanId', header: '申请编号', render: (r) => <span class="font-mono text-xs">{r.loanId}</span> },
        { key: 'userPhone', header: '手机号' },
        { key: 'repaymentCode', header: '还款编号', render: (r) => <span class="font-mono text-xs">{r.repaymentCode}</span> },
        { key: 'due', header: '应付金额', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.due)}</span> },
        { key: 'paid', header: '实付金额', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.paid)}</span> },
        { key: 'paidAt', header: '支付成功时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.paidAt}</span> },
        { key: 'method', header: '支付渠道' },
        { key: 'txId', header: '渠道交易号', render: (r) => <span class="font-mono text-xs">{r.txId}</span> },
        {
          key: 'status',
          header: '支付状态',
          render: (r) => <StatusBadge status={r.status} />,
        },
      ]
      const recordColumns: Column<R>[] = [
        ...base,
        { key:'repaymentType', header:'还款类型', render:(r)=>r.early || r.transactionType==='展期支付'
          ? <Badge variant="secondary" class={r.transactionType==='展期支付'
            ? 'whitespace-nowrap bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200'
            : 'whitespace-nowrap bg-primary/10 text-primary'}>{r.repaymentType}</Badge>
          : <span class="whitespace-nowrap text-muted-foreground">{r.repaymentType}</span> },
      ]

      const early = rows.filter((r) => r.early)
      const anomalies = rows.filter((r) => ['还款失败', '待人工核对'].includes(r.status))

      return (
        <Tabs defaultValue="records">
          <TabsList>
            <TabsTrigger value="records">还款记录</TabsTrigger>
            <TabsTrigger value="early">提前还款（{early.length}）</TabsTrigger>
            <TabsTrigger value="anomaly">还款异常（{anomalies.length}）</TabsTrigger>
            <TabsTrigger value="negotiated">协商还款</TabsTrigger>
          </TabsList>
          <TabsContent value="negotiated"><NegotiatedRepayment /></TabsContent>
          <TabsContent value="records">
            <DataTable userSearchResource="repayments"
              columns={recordColumns}
              data={rows}
              rowKey="id"
              exportName="还款记录"
              exactSearchKeys={numberSearchKeys} searchPlaceholder="申请编号 / 还款编号 / 渠道交易号"
              filters={[
                { key: 'transactionType', label: '交易类型', options: ['还款', '展期支付'] },
                { key: 'status', label: '状态', options: ['待还款', '处理中', '已还款', '还款失败', '已逾期', '已退款'] },
                { key: 'method', label: '方式', options: ['GCash', 'Maya', '7-Eleven', '银行转账'] },
              ]}
            />
          </TabsContent>
          <TabsContent value="early">
            <DataTable userSearchResource="repayments" columns={base} data={early} rowKey="id" exportName="提前还款" exactSearchKeys={numberSearchKeys} searchPlaceholder="申请编号 / 还款编号 / 渠道交易号" />
          </TabsContent>
          <TabsContent value="anomaly">
            <DataTable userSearchResource="repayments" columns={base} data={anomalies} rowKey="id" exportName="还款异常" exactSearchKeys={numberSearchKeys} searchPlaceholder="申请编号 / 还款编号 / 渠道交易号" />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
