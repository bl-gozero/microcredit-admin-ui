import { formatAdminTime } from '@/lib/admin-time'
import { defineComponent, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DataTable, type Column } from '@/components/admin/data-table'
import { FlowSteps } from '@/components/admin/flow-steps'
import { InfoGrid, StatusBadge } from '@/components/admin/shared'
import { APPLICATION_FLOW, applications, products, refreshAfterWrite } from '@/lib/page-data'
import { money } from '@/lib/format'
import { apiData,canOperatePage } from '@/lib/admin-auth'
import { ActionDialog } from '@/components/admin/action-dialog'

type A = (typeof applications)[number]
const updatedFlow = ['待审核','审核通过','待签署合同','待放款','放款成功']
function newStep(status:string) {
  if(status==='审核未通过')return 0
  if(status==='放款失败')return 3
  if(status==='已结清')return updatedFlow.length - 1
  return Math.max(0,updatedFlow.indexOf(status))
}

type LoanContext = {
  terms?:{currency?:string;interestBps?:number;serviceBps?:number;auditBps?:number}
  principalMinor?:number; interestMinor?:number; serviceMinor?:number; auditMinor?:number; netMinor?:number
  flowVersion?:number
  applicant?:{phone:string;country:string;realName:string;verificationStatus:string;documentType:string;verifiedAt:string;payout?:{institution:string;type:string;last4:string}}
  profile?:{employment:string;monthlyIncomeMinor:number;monthlyDebtMinor:number}
  authorization?:{method:string;result:string;at:string}
  lockCost?:{usdMinor:number;pkrMinor?:number;rateMicros:number;effectiveAt?:string}
  extensions?:{extensionNumber:number;dueUnix:number;nextDueUnix:number;totalMinor:number}[]
}
const dateText=(value?:string)=>value?formatAdminTime(value):'未记录'
const jobs:Record<string,string>={employed:'受雇','self-employed':'自雇',student:'学生',other:'其他'}
const documentNames:Record<string,string>={passport:'护照','identity-card':'身份证','residence-permit':'居留证'}
const kycLabels:Record<string,string>={verified:'已认证',unverified:'未认证',pending:'待审核',reviewing:'人工复核',rejected:'审核失败',resubmit_required:'待重新提交'}

const ApplicationContext=defineComponent({
  props:{id:{type:Number,required:true}},
  setup(props){
    const details=ref<LoanContext>()
    const loading=ref(false),error=ref('')
    async function load(){
      loading.value=true;error.value=''
      try{details.value=await apiData<LoanContext>(`applications/${props.id}/context`)}
      catch(err){error.value=err instanceof Error?err.message:'无法加载申请资料'}
      finally{loading.value=false}
    }
    onMounted(load)
    function section(title:string, fields:{label:string;value:string|undefined}[]){
      return <section class="flex flex-col gap-2"><h3 class="text-sm font-semibold">{title}</h3><InfoGrid items={fields.map(field=>({...field,value:field.value||'未记录'}))}/></section>
    }
    return ()=>{
      if(loading.value)return <p role="status">正在加载申请资料</p>
      if(error.value)return <p role="alert">{error.value} <Button variant="link" onClick={load}>重试</Button></p>
      const data=details.value
      if(!data)return null
      const applicant=data.applicant, profile=data.profile, auth=data.authorization, terms=data.terms
      const format=(value?:number)=>{
        if(value===undefined||!terms?.currency)return undefined
        const digits = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: terms.currency }).resolvedOptions().maximumFractionDigits ?? 2
        return new Intl.NumberFormat('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value / 10 ** digits)
      }
      const rate=(value?:number)=>value===undefined?undefined:`${value/100}%`
      return <>
        {section(data.flowVersion===2?'用户基本信息（申请时）':'用户基本信息（当前资料）',[{label:'手机号',value:applicant?.phone},{label:'国家或地区',value:applicant?.country}])}
        {section('身份认证',[{label:'真实姓名',value:applicant?.realName},{label:'认证状态',value:kycLabels[applicant?.verificationStatus??'']},{label:'证件类型',value:documentNames[applicant?.documentType??'']},{label:'审核通过时间',value:dateText(applicant?.verifiedAt)}])}
        {section('工作与收入',[{label:'工作情况',value:jobs[profile?.employment??'']},{label:'月收入',value:format(profile?.monthlyIncomeMinor)}])}
        {section('财务与收款账户',[{label:'每月现有还款',value:format(profile?.monthlyDebtMinor)},{label:'收款机构',value:applicant?.payout?.institution},{label:'账户类型',value:applicant?.payout?.type},{label:'尾号',value:applicant?.payout?.last4}])}
        {section('贷款试算',[{label:'借款利率',value:rate(terms?.interestBps)},{label:'利息',value:format(data.interestMinor)},
          {label:'手续费率',value:rate(terms?.serviceBps)},{label:'手续费',value:format(data.serviceMinor)},
          {label:'审计费率',value:rate(terms?.auditBps)},{label:'审计费',value:format(data.auditMinor)},
          {label:'综合借款成本',value:data.interestMinor===undefined?undefined:format(data.interestMinor+(data.serviceMinor??0)+(data.auditMinor??0))},
          {label:'实际到账',value:format(data.netMinor)},{label:'到期应还',value:format(data.principalMinor)}])}
        {section('用户授权记录',[{label:'方式',value:auth?.method},{label:'结果',value:auth?.result},{label:'授权时间',value:dateText(auth?.at)}])}
        {data.lockCost && section('平台锁机成本',[
          {label:'原始费用',value:`USD ${(data.lockCost.usdMinor/100).toFixed(2)}`},
          {label:'折算费用',value:data.lockCost.pkrMinor===undefined?'待折算':`Rs ${(data.lockCost.pkrMinor/100).toFixed(2)}`},
          {label:'结算汇率',value:data.lockCost.rateMicros?String(data.lockCost.rateMicros/1_000_000):'待配置'},
          {label:'汇率生效时间',value:dateText(data.lockCost.effectiveAt)},
        ])}
        {section('展期记录',[{label:'展期次数',value:String(data.extensions?.length??0)},...(data.extensions??[]).map(item=>({
          label:`第 ${item.extensionNumber} 次展期`,
          value:`${dateText(new Date(item.dueUnix*1000).toISOString())} → ${dateText(new Date(item.nextDueUnix*1000).toISOString())} · ${format(item.totalMinor)}`,
        }))])}
      </>
    }
  },
})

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
          {label:'审核时间',value:formatAdminTime(review.value.reviewedAt)},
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
              <FlowSteps steps={row.flowVersion===2?updatedFlow:APPLICATION_FLOW} current={row.flowVersion===2?newStep(row.status):stepIndex(row.status)} failed={['审核未通过','放款失败'].includes(row.status)} />
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">申请信息</h3>
                <InfoGrid
                  items={[
                    { label: '贷款产品', value: row.product },
                    { label: '申请金额', value: money(row.amount) },
                    { label: '借款期限', value: row.term },
                    { label: '申请提交时间', value: row.appliedAt },
                    { label: '申请状态', value: <StatusBadge status={row.status} /> },
                  ]}
                />
              </section>
              <ApplicationReview key={row.status} id={row.recordId} />
              {canOperatePage('/applications')&&<div class="flex flex-wrap gap-2">
                {(row.status==='待审核'||row.status==='已提交'?[
                  {id:'approve',label:'审核通过'},{id:'reject',label:'审核拒绝'},
                ]:row.status==='审核通过'?[{id:'issue-contract',label:'生成演练合同'}]:[]).map(action=>
                  <ActionDialog key={action.id} title={action.label} requireReason={action.id==='reject'} reasonLabel="拒绝原因" trigger={<Button>{action.label}</Button>}
                    onConfirm={async(reason:string)=>{await apiData(`applications/${row.recordId}/actions`,'POST',{action:action.id,reason});await refreshAfterWrite('applications')}}/>)}
              </div>}
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">设备与额度评估</h3>
                <InfoGrid
                  items={[
                    { label: '申请设备', value: row.device },
                    { label: '型号库评估额度', value: money(row.assessedLimit) },
                  ]}
                />
              </section>
              <ApplicationContext key={row.status} id={row.recordId} />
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
    const route=useRoute()
    return () => {
      const search=typeof route.query.search==='string'?route.query.search:''
      const options = new Map(applications.filter(row=>row.productId).map(row=>[row.productId,row.product]))
      products.forEach(product=>options.set(product.id,product.id+'-'+product.name))
      return (
        <DataTable key={search} initialQuery={search} userSearchResource="applications"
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
              options: ['待审核','已提交', '审核中', '待补充资料', '审核通过', '审核未通过', '待签署合同', '谷歌授权','待放款', '放款处理中', '放款成功', '已取消'],
            },
            { key: 'productId', label: '产品', options: [...options].map(([value,label])=>({value,label})) },
          ]}
        />
      )
    }
  },
})
