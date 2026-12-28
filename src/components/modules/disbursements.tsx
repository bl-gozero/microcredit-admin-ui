import { defineComponent, shallowRef } from 'vue'
import { ElMessage } from 'element-plus'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { Notice, StatusBadge } from '@/components/admin/shared'
import { disbursements, refreshAfterWrite } from '@/lib/page-data'
import { apiData, canOperatePage } from '@/lib/admin-auth'
import { money } from '@/lib/format'

type D = (typeof disbursements)[number]
const numberSearchKeys: (keyof D)[] = ['loanId','disbursementCode']
const payoutStatuses: Record<string, string> = {pending:'放款处理中，请勿重复提交',review:'正在确认放款结果，请稍后查看',succeeded:'放款成功',failed:'放款失败'}

async function runDonepayPayout(applicationId: number | null, query: boolean) {
  if (!applicationId) throw new Error('找不到关联贷款申请')
  const path = 'applications/' + applicationId + '/donepay-payout'
  const order = await apiData<{paymentOrderNo:string;paymentStatus:string;failureReason?:string}>(query ? path + '/status' : path, 'POST', {})
  const message = `商户单号 ${order.paymentOrderNo} · ${order.failureReason ?? payoutStatuses[order.paymentStatus] ?? order.paymentStatus}`
  if (order.paymentStatus === 'failed') ElMessage.error(message)
  else ElMessage.info(message)
  await refreshAfterWrite('applications','disbursements')
}

export const DisbursementsModule = defineComponent({
  name: "DisbursementsModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(disbursements)

    return () => {
      const rows = rowsState.value

      const base: Column<D>[] = [
        { key: 'loanId', header: '申请编号', render: (r) => <span class="font-mono text-xs">{r.loanId}</span> },
        { key: 'userPhone', header: '手机号' },
        { key: 'disbursementCode', header: '放款编号', render: (r) => <span class="font-mono text-xs">{r.disbursementCode}</span> },
        { key: 'amount', header: '借款本金', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.amount)}</span> },
        { key: 'fees', header: '扣除费用', className: 'text-right', render: (r) => <span class="tabular-nums text-muted-foreground">-{money(r.fees)}</span> },
        { key: 'actual', header: '实际到账', className: 'text-right', render: (r) => <span class="font-medium tabular-nums">{money(r.actual)}</span> },
        { key: 'account', header: '收款账户' },
        { key: 'channel', header: '放款渠道' },
        { key: 'appliedAt', header: '申请时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.appliedAt}</span> },
        { key: 'status', header: '放款状态', render: (r) => <StatusBadge status={r.status} /> },
      ]

      const withActions: Column<D>[] = [
        ...base,
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) => {
            if ((r.wivlinkPilot || r.donepayFormalPayout) && r.status === '放款成功' && canOperatePage('/disbursements')) return (
              <ActionDialog
                trigger={<Button size="sm" class="h-7">重试设备同步</Button>}
                title="核对并重试设备同步"
                description="先查询设备状态，再核对最近一次设备操作。不会重新收款或放款。"
                hideReason
                onConfirm={async () => {
                  if (!r.applicationId) throw new Error('找不到关联贷款申请')
                  await apiData('disbursements/' + r.applicationId + '/wivlink-retry-extension', 'POST', {})
                  ElMessage.success('设备状态已核对')
                }}
              />
            )
            if (r.donepayFormalPayout && canOperatePage('/disbursements')) return (
              <div class="flex justify-end gap-2">
                {r.donepayFormalPayout && ['待放款','放款失败'].includes(r.status) && <ActionDialog
 trigger={<Button variant="outline" size="sm" class="h-7">取消放款</Button>}
 title="取消放款并解除设备管控"
 description="申请将关闭并记录原因。系统会核对放款结果，已支付或结果未知时无法取消。"
 requireReason
 onConfirm={async (reason:string)=>{
 if(!r.applicationId)throw new Error('找不到申请')
 await apiData('applications/'+r.applicationId+'/actions','POST',{action:'cancel-payout',reason})
 await refreshAfterWrite('applications','disbursements')
 ElMessage.success('放款已取消，已安排解除设备管控')
 }}/>}
 {['待放款','放款失败'].includes(r.status) && <ActionDialog
                  trigger={<Button size="sm" class="h-7">DONEPAY 正式放款</Button>}
                  title="确认提交 DONEPAY 正式代付"
                  description="本次操作将向申请绑定的收款钱包发起真实转账，请确认订单和金额。"
                  hideReason
                  onConfirm={() => runDonepayPayout(r.applicationId,false)}
                />}
                <ActionDialog
                  trigger={<Button variant="link" size="sm" class="h-7">查询代付结果</Button>}
                  title="查询 DONEPAY 代付"
                  hideReason
                  onConfirm={() => runDonepayPayout(r.applicationId,true)}
                />
              </div>
            )
            return <span class="text-xs text-muted-foreground">—</span>
          },
        },
      ]

      const pending = rows.filter((r) => ['待放款', '放款处理中'].includes(r.status))
      const failed = rows.filter((r) => r.status === '放款失败')

      return (
        <Tabs defaultValue="pending">
          <TabsList>
            <TabsTrigger value="pending">放款申请（{pending.length}）</TabsTrigger>
            <TabsTrigger value="records">放款记录</TabsTrigger>
            <TabsTrigger value="failed">放款失败处理（{failed.length}）</TabsTrigger>
          </TabsList>
          <TabsContent value="pending" class="flex flex-col gap-3">
            <Notice>放款前置条件：合同已签署、设备已激活且管控中。提交 DONEPAY 将真实转账。实际到账金额 = 借款本金 − 利息 − 服务费 − 审计费。</Notice>
            <DataTable userSearchResource="disbursements" columns={withActions} data={pending} rowKey="id" exportName="放款申请" exactSearchKeys={numberSearchKeys} searchPlaceholder="申请编号 / 放款编号" />
          </TabsContent>
          <TabsContent value="records">
            <DataTable userSearchResource="disbursements"
              columns={rows.some(r => r.wivlinkPilot || r.donepayFormalPayout) ? withActions : base}
              data={rows}
              rowKey="id"
              exportName="放款记录"
              exactSearchKeys={numberSearchKeys} searchPlaceholder="申请编号 / 放款编号"
              filters={[
                { key: 'status', label: '状态', options: ['待放款', '放款处理中', '放款成功', '放款失败', '已取消'] },
                { key: 'channel', label: '渠道', options: ['GCash', 'Maya', '银行转账'] },
              ]}
            />
          </TabsContent>
          <TabsContent value="failed">
            <DataTable userSearchResource="disbursements" columns={withActions} data={failed} rowKey="id" exportName="放款失败处理" exactSearchKeys={numberSearchKeys} searchPlaceholder="申请编号 / 放款编号" />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
