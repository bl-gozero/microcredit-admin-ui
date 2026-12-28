import { defineComponent, ref, shallowRef } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { repayments } from '@/lib/page-data'
import { money } from '@/lib/format'
import { apiData, canOperatePage } from '@/lib/admin-auth'

type R = (typeof repayments)[number]
const numberSearchKeys: (keyof R)[] = ['loanId','repaymentCode','txId']

type NegotiatedOrder = {
  id: number
  code: string
  currency: string
  status: string
  eligible: boolean
  dueMinor?: number
  unlockStatus?: 'pending' | 'confirmed'
  payment?: {
    paymentStatus: string
    paymentOrderNo: string
    checkoutUrl?: string
    originalDueMinor?: number
    negotiatedMinor?: number
    receivedMinor?: number
    waivedMinor?: number
  }
}

const paymentStatus: Record<string, string> = {
  pending: '待支付',
  failed: '支付失败或已失效',
  review: '待人工核对',
  succeeded: '支付成功',
}

const NegotiatedRepayment = defineComponent({
  setup() {
    const code = ref('')
    const amount = ref('')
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
        order.value = undefined
        amount.value = ''
        order.value = await load(code.value.trim())
      })
    }

    function create(current: NegotiatedOrder) {
      return perform(async () => {
        const value = amount.value.trim()
        const amountMinor = Math.round(Number(value) * 100)
        if (!/^\d+(\.\d{1,2})?$/.test(value) || !Number.isSafeInteger(amountMinor) ||
          amountMinor <= 0 || amountMinor >= (current.dueMinor ?? 0)) {
          throw new Error('请输入大于 0、小于当前应还的金额，最多两位小数')
        }
        const payment = await apiData<NonNullable<NegotiatedOrder['payment']>>(
          `${path}/${current.id}`, 'POST', { amountMinor },
        )
        order.value = { ...current, payment }
        if (payment.paymentStatus === 'pending' && !payment.checkoutUrl) {
          notice.value = '暂未收到支付链接，请先查询支付状态'
        }
      })
    }

    function refresh(current: NegotiatedOrder) {
      return perform(async () => {
        if (current.payment?.paymentStatus === 'pending' && canOperatePage('/repayments')) {
          await apiData(`${path}/${current.id}/status`, 'POST')
        }
        order.value = await load(current.code)
      })
    }

    async function copy(link: string) {
      try {
        await navigator.clipboard.writeText(link)
        notice.value = '已复制支付链接'
      } catch {
        notice.value = '请选中支付链接并手动复制'
      }
    }

    return () => {
      const current = order.value
      const payment = current?.payment
      const blocked = payment?.paymentStatus === 'pending' || payment?.paymentStatus === 'review'
      const canWrite = canOperatePage('/repayments')
      const format = (minor: number) => `${current?.currency ?? 'PKR'} ${money(minor / 100)}`
      return (
        <section class="grid max-w-3xl gap-4 rounded-md border p-4">
          <form class="flex flex-wrap items-end gap-2" onSubmit={(event: Event) => { event.preventDefault(); void search() }}>
            <label class="grid gap-1 text-sm">
              申请编号
              <Input value={code.value} onValueChange={(value: string) => { code.value = value }} required disabled={busy.value} />
            </label>
            <Button type="submit" variant="outline" disabled={busy.value}>查询订单</Button>
          </form>
          {current && <div class="grid gap-3">
            <dl class="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]">
              <dt>申请编号</dt><dd>{current.code}</dd>
              <dt>订单状态</dt><dd>{current.status === 'settled' ? '已结清' : current.status === 'funded' ? '待还款' : '暂不可发起协商还款'}</dd>
              {current.dueMinor !== undefined && <><dt>当前应还</dt><dd>{format(current.dueMinor)}</dd></>}
              {payment && <><dt>支付状态</dt><dd>{paymentStatus[payment.paymentStatus] ?? '待核对'}</dd></>}
              {payment?.originalDueMinor !== undefined && <><dt>原应还</dt><dd>{format(payment.originalDueMinor)}</dd></>}
              {payment?.negotiatedMinor !== undefined && <><dt>协商金额</dt><dd>{format(payment.negotiatedMinor)}</dd></>}
              {payment?.receivedMinor !== undefined && <><dt>实收</dt><dd>{format(payment.receivedMinor)}</dd></>}
              {payment?.waivedMinor !== undefined && <><dt>减免</dt><dd>{format(payment.waivedMinor)}</dd><dt>剩余应还</dt><dd>{format(0)}</dd></>}
              {current.unlockStatus && <><dt>设备状态</dt><dd>{current.unlockStatus === 'confirmed' ? '已解锁' : '解锁待确认'}</dd></>}
            </dl>
            {blocked && <p class="text-sm text-muted-foreground">已有待处理支付单，请等支付失败或链接失效后再发起。</p>}
            {canWrite && current.eligible && !blocked && (current.dueMinor ?? 0) > 0 &&
              <form class="flex flex-wrap items-end gap-2" onSubmit={(event: Event) => { event.preventDefault(); void create(current) }}>
                <label class="grid gap-1 text-sm">
                  协商金额（{current.currency}）
                  <Input value={amount.value} onValueChange={(value: string) => { amount.value = value }} inputmode="decimal" required disabled={busy.value} />
                </label>
                <Button type="submit" disabled={busy.value}>生成协商支付链接</Button>
              </form>}
            {payment?.checkoutUrl && <div class="flex flex-wrap items-end gap-2">
              <label class="grid min-w-0 flex-1 gap-1 text-sm">
                支付链接
                <Input value={payment.checkoutUrl} readonly />
              </label>
              <Button type="button" variant="outline" onClick={() => void copy(payment.checkoutUrl!)}>复制链接</Button>
            </div>}
            {payment && <div>
              <Button type="button" variant="outline" disabled={busy.value} onClick={() => void refresh(current)}>查询支付状态</Button>
            </div>}
          </div>}
          {error.value && <p role="alert" class="text-sm text-destructive">{error.value}</p>}
          {notice.value && <p role="status" class="text-sm">{notice.value}</p>}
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
