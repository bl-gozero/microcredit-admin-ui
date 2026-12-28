import { defineComponent, shallowRef } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { repayments } from '@/lib/page-data'
import { money } from '@/lib/format'

type R = (typeof repayments)[number]
const numberSearchKeys: (keyof R)[] = ['loanId','repaymentCode','txId']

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
          </TabsList>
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
