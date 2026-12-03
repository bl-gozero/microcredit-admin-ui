import { defineComponent, onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DataTable, type Column } from '@/components/admin/data-table'
import { FlowSteps } from '@/components/admin/flow-steps'
import { InfoGrid, StatusBadge } from '@/components/admin/shared'
import { APPLICATION_FLOW, applications, applicationFees, products } from '@/lib/page-data'
import { money } from '@/lib/format'
import { apiData } from '@/lib/admin-auth'

type A = (typeof applications)[number]

function stepIndex(status: string) {
  const index = APPLICATION_FLOW.indexOf(status as (typeof APPLICATION_FLOW)[number])
  if (index >= 0) return index
  if (status === '待补充资料') return 1
  if (status === '审核未通过') return 2
  if (status === '已签署') return 3
  if (status === '放款失败') return 5
  if (status === '已结清') return APPLICATION_FLOW.length - 1
  return 0
}

type Review = {status:string;reviewer:string;reason:string;reviewedAt:string}

const ApplicationReview = defineComponent({
  props:{id:{type:Number,required:true}},
  setup(props){
    const review=ref<Review|null>(null)
    const error=ref('')
    const loading=ref(false)
    async function load(){
      error.value=''
      loading.value=true
      try {
        review.value=(await apiData<{review:Review|null}>(`applications/${props.id}/review`)).review
      } catch(e) {
        error.value=e instanceof Error?e.message:'无法加载审核记录'
      } finally {loading.value=false}
    }
    onMounted(load)
    return ()=><section class="flex flex-col gap-2">
      <h3 class="text-sm font-semibold">审核记录</h3>
      {loading.value?<p role="status" class="text-sm text-muted-foreground">正在加载审核记录</p>
        :error.value?<div role="alert" class="text-sm">{error.value} <Button variant="link" onClick={load}>重试</Button></div>
        :review.value?<InfoGrid items={[
          {label:'审核结论',value:<StatusBadge status={review.value.status==='approved'?'审核通过':'审核未通过'}/>},
          {label:'审核人',value:review.value.reviewer||'—'},
          {label:'审核时间',value:new Date(review.value.reviewedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})},
          {label:'审核原因',value:<span class="whitespace-pre-wrap">{review.value.reason||'—'}</span>},
        ]}/>:<p class="text-sm text-muted-foreground">暂无审核记录</p>}
    </section>
  },
})

const DetailSheet = defineComponent({
  name: "DetailSheet",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({ row }: { row: A }) {
      const fees = applicationFees(row.id)
      return (
        <Sheet>
          <SheetTrigger render={<Button variant="link" size="sm" class="h-auto p-0" />}>详情</SheetTrigger>
          <SheetContent class="w-full overflow-y-auto sm:max-w-xl">
            <SheetHeader>
              <SheetTitle>申请详情 · {row.id}</SheetTitle>
              <SheetDescription>
                {row.userName}（{row.userId}）· {row.appliedAt}
              </SheetDescription>
            </SheetHeader>
            <div class="flex flex-col gap-5 px-4 pb-6">
              <FlowSteps steps={APPLICATION_FLOW} current={stepIndex(row.status)} failed={row.status === '审核未通过'} />
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">申请信息</h3>
                <InfoGrid
                  items={[
                    { label: '贷款产品', value: row.product },
                    { label: '申请金额', value: money(row.amount) },
                    { label: '借款期限', value: row.term },
                    { label: '申请状态', value: <StatusBadge status={row.status} /> },
                  ]}
                />
              </section>
              <ApplicationReview id={row.recordId} />
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">设备与额度评估</h3>
                <InfoGrid
                  items={[
                    { label: '申请设备', value: row.device },
                    { label: '型号库评估额度', value: money(row.assessedLimit) },
                    { label: '谷歌账户授权', value: stepIndex(row.status) >= 4 ? '已授权' : '未授权' },
                  ]}
                />
              </section>
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">费用明细（放款时扣除）</h3>
                <InfoGrid
                  items={[
                    { label: '利息', value: money(fees.interest) },
                    { label: '服务费', value: money(fees.service) },
                    { label: '审计费', value: money(fees.audit) },
                    { label: '实际到账金额', value: <span class="font-semibold text-primary">{money(fees.net)}</span> },
                    { label: '到期应还本金', value: money(row.amount) },
                  ]}
                />
              </section>
            </div>
          </SheetContent>
        </Sheet>
      )
    }
    return () => render(attrs as never)
  },
})

const columns: Column<A>[] = [
  { key: 'id', header: '申请编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
  { key: 'userName', header: '手机号' },
  { key: 'product', header: '贷款产品' },
  { key: 'amount', header: '申请金额', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.amount)}</span> },
  { key: 'term', header: '期限' },
  { key: 'appliedAt', header: '申请时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.appliedAt}</span> },
  { key: 'status', header: '申请状态', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'actions', header: '操作', className: 'text-right', render: (r) => <DetailSheet row={r} /> },
]

export const ApplicationsModule = defineComponent({
  name: "ApplicationsModule",
  inheritAttrs: false,
  setup() {
    return () => {
      const options = new Map(applications.filter(row=>row.productId).map(row=>[row.productId,row.product]))
      products.forEach(product=>options.set(product.id,product.id+'-'+product.name))
      return (
        <DataTable userSearchResource="applications"
          columns={columns}
          data={applications}
          rowKey="id"
          exportName="贷款申请"
          numericSearchKey="userId"
          exactSearchKeys={['id']}
          searchKeys={['userName']}
          searchPlaceholder="申请编号 / 手机号"
          filters={[
            {
              key: 'status',
              label: '状态',
              options: ['已提交', '审核中', '待补充资料', '审核通过', '审核未通过', '待签署合同', '谷歌授权', '放款处理中', '放款成功', '已取消'],
            },
            { key: 'productId', label: '产品', options: [...options].map(([value,label])=>({value,label})) },
          ]}
        />
      )
    }
  },
})
