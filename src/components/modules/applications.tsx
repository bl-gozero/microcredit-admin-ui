import { extensionPayments, type ExtensionPayment } from './extension-payments'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ElMessage } from 'element-plus'
import { DeviceStatus } from './device-status'
import { formatAdminTime } from '@/lib/admin-time'
import { AdjustBillDueTime } from './adjust-bill-due-time'
import { defineComponent, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DataTable, type Column } from '@/components/admin/data-table'
import { FlowSteps } from '@/components/admin/flow-steps'
import { InfoGrid, StatusBadge } from '@/components/admin/shared'
import { APPLICATION_FLOW, applications, currencyDigits, products, refreshAfterWrite } from '@/lib/page-data'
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
  applicant?:{payout?:{institution:string;last4:string}}
  payoutNumber?:string
  lockCost?:{usdMinor:number;pkrMinor?:number;rateMicros:number;effectiveAt?:string}
  extensions?:ExtensionPayment[]
}
const dateText=(value?:string)=>value?formatAdminTime(value):'未记录'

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
      const payout=data.applicant?.payout, terms=data.terms
      const format=(value?:number)=>{
        if(value===undefined||!terms?.currency)return undefined
        const digits = currencyDigits(terms.currency)
        return new Intl.NumberFormat('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value / 10 ** digits)
      }
      const rate=(value?:number)=>value===undefined?undefined:`${value/100}%`
      return <>
        <section class="flex flex-col gap-2">
          <h3 class="text-sm font-semibold">收款账户</h3>
          <InfoGrid items={[
            {label:'收款机构', value:payout?.institution || '未记录'},
            {label:'收款账号', value:data.payoutNumber || (payout?.last4 ? `•••• ${payout.last4}` : '未记录')},
          ]} />
        </section>
        {section('贷款试算',[{label:'借款利率',value:rate(terms?.interestBps)},{label:'利息',value:format(data.interestMinor)},
          {label:'手续费率',value:rate(terms?.serviceBps)},{label:'手续费',value:format(data.serviceMinor)},
          {label:'审计费率',value:rate(terms?.auditBps)},{label:'审计费',value:format(data.auditMinor)},
          {label:'综合借款成本',value:data.interestMinor===undefined?undefined:format(data.interestMinor+(data.serviceMinor??0)+(data.auditMinor??0))},
          {label:'实际到账',value:format(data.netMinor)},{label:'到期应还',value:format(data.principalMinor)}])}
        {data.lockCost && section('锁机费用',[
          {label:'原始费用',value:`USD ${(data.lockCost.usdMinor/100).toFixed(2)}`},
          {label:'折算费用',value:data.lockCost.pkrMinor===undefined?'待折算':`Rs ${(data.lockCost.pkrMinor/100).toFixed(2)}`},
          {label:'结算汇率',value:data.lockCost.rateMicros?String(data.lockCost.rateMicros/1_000_000):'待配置'},
          {label:'汇率生效时间',value:dateText(data.lockCost.effectiveAt)},
        ])}
        {extensionPayments(data.extensions??[])}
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

type Review = {riskScore?:number|null;status:string;reviewer:string;reason:string;reviewedAt:string}

const ApplicationReview = defineComponent({
  props:{id:{type:Number,required:true},status:{type:String,required:true}},
  setup(props){
    const review=ref<Review|null>(null),canRetryRisk=ref(false),initialPending=ref(false)
    const error=ref('')
    const loading=ref(false)
    async function load(){
      error.value=''
      loading.value=true
      try {
        const result=await apiData<{review:Review|null;initialPending?:boolean;canRetryRisk?:boolean}>(`applications/${props.id}/review`)
        review.value=result.review
        canRetryRisk.value=!!result.canRetryRisk
        initialPending.value=!!result.initialPending
      } catch(e) {
        error.value=e instanceof Error?e.message:'无法加载审核记录'
      } finally {loading.value=false}
    }
    onMounted(load)
    return ()=><section class="flex flex-col gap-2">
      <h3 class="text-sm font-semibold">审核记录</h3>
      {canRetryRisk.value && !loading.value && <div>风控接口异常，申请仍在审核中。{canOperatePage('/applications')&&<ActionDialog title="重新风控" trigger={<Button>重新风控</Button>} onConfirm={async()=>{await apiData(`applications/${props.id}/actions`,'POST',{action:'retry-risk'});canRetryRisk.value=false;await refreshAfterWrite('applications');await load()}}/>}</div>}
      {loading.value?<p role="status" class="text-sm text-muted-foreground">正在加载审核记录</p>
        :error.value?<div role="alert" class="text-sm">{error.value} <Button variant="link" onClick={load}>重试</Button></div>
        :review.value?<InfoGrid items={[
          {label:'审核结论',value:<StatusBadge status={review.value.status==='approved'?'审核通过':'审核未通过'}/>},
          {label:'模型分',value:review.value.riskScore ?? '—'},
          {label:'审核人',value:review.value.reviewer||'—'},
          {label:'审核时间',value:formatAdminTime(review.value.reviewedAt)},
          {label:'审核原因',value:<span class="whitespace-pre-wrap">{review.value.reason||'—'}</span>},
        ]}/>:<p class="text-sm text-muted-foreground">{initialPending.value?'正在进行首次风控':canRetryRisk.value?'可重新风控或人工审核':'暂无审核记录'} <Button variant="link" onClick={async()=>{await load();await refreshAfterWrite('applications')}}>刷新审核状态</Button></p>}
      {!initialPending.value&&!loading.value&&!error.value&&!review.value&&canOperatePage('/applications')&&<div class="flex flex-wrap gap-2">
                {(props.status==='待审核'||props.status==='已提交'?[
                  {id:'approve',label:'审核通过'},{id:'reject',label:'审核拒绝'},
                ]:[]).map(action=>
                  <ActionDialog key={action.id} title={action.label} requireReason={action.id==='reject'} reasonLabel="拒绝原因" trigger={<Button>{action.label}</Button>}
                    onConfirm={async(reason:string)=>{await apiData(`applications/${props.id}/actions`,'POST',{action:action.id,reason});await refreshAfterWrite('applications')}}/>)}
              </div>}
    </section>
  },
})

const testLabels = { fund:'放款', extend:'展期', settle:'结清' }
type TestAction = keyof typeof testLabels
const TestActions = defineComponent({
  props: { row: {type:Object as () => A, required:true} },
  setup(props){
    const selected=ref<TestAction>()
    const busy=ref(false)
    const error=ref('')
    const preview=ref<NonNullable<A['test']>>()
    async function submit(){
      const action=selected.value, info=preview.value
      if(!action||!info||busy.value)return
      busy.value=true
      try {
        const result=await apiData<{warning:string}>('applications/'+props.row.recordId+'/test-action','POST',
          {action,orderNo:info.orderNo,mode:info.mode,count:info.count,amount:info[action]})
        selected.value=undefined
        if(result.warning)ElMessage.warning(result.warning)
        else ElMessage.success('测试'+testLabels[action]+'成功')
        await refreshAfterWrite('applications')
      }catch(e){error.value=e instanceof Error?e.message:'请刷新后核对订单状态'}
      finally{busy.value=false}
    }
    return ()=>{
      const options=props.row.test
      if(!options)return null
      const action=selected.value, info=preview.value
      const linked=info?.mode==='wivlink'
      return <>
        {(Object.keys(testLabels) as TestAction[]).map(k=>options[k]>0 && canOperatePage(k==='fund'?'/disbursements':'/repayments') &&
          <Button size="sm" variant="outline" onClick={()=>{preview.value={...options};selected.value=k;error.value=''}}>测试{testLabels[k]}</Button>)}
        {action && info && <Dialog open onOpenChange={(open:boolean)=>{if(!busy.value&&!open)selected.value=undefined}}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>测试{testLabels[action]}</DialogTitle>
              <DialogDescription>申请 #{props.row.recordId} · 模拟金额 Rs {money(info[action]/100)}{info.orderNo?' · 支付单 '+info.orderNo+'。仅模拟本地入账，请勿在收银台付款。':'，无真实资金划转。'}</DialogDescription>
            </DialogHeader>
            <div class="grid gap-3">
              <label><input type="radio" checked={!linked} disabled={linked}/> 仅{testLabels[action]}</label>
              <label><input type="radio" checked={linked} disabled={!linked}/> {testLabels[action]} + {action==='settle'?'解除管控':'锁机'}</label>
              <p class="text-sm text-muted-foreground">{linked?'设备已管控，提交后将真实调用 Wivlink。'+(action==='settle'?'将解除设备管控。':info.minutes?info.minutes+' 分钟后锁机。':'按账单到期时间锁机。'):'未激活设备，仅模拟记账。'}</p>
              {error.value && <p role="alert" class="text-sm text-destructive">{error.value}</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" disabled={busy.value} onClick={()=>selected.value=undefined}>取消</Button>
              <Button disabled={busy.value} onClick={submit}>{busy.value?'处理中…':'确认测试'+testLabels[action]}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>}
      </>
    }
  }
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
              <ApplicationReview status={row.status} key={row.status} id={row.recordId} />
              <section class="flex flex-col gap-2">
                <h3 class="text-sm font-semibold">设备与额度评估</h3>
                <InfoGrid
                  items={[
                    { label: '申请设备', value: row.device },
                    { label: '型号库评估额度', value: money(row.assessedLimit) },
                  ]}
                />
              </section>
              <DeviceStatus key={row.recordId} id={row.recordId} />
              <ApplicationContext key={row.recordId+'-'+row.status} id={row.recordId} />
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
  { key: 'actions', header: '操作', className: 'text-right', render: (r) => <div class="flex flex-wrap items-center justify-end gap-2"><DetailSheet row={r} />{r.test && <TestActions row={r} key={r.recordId}/> }{r.canAdjustDueTime ? <AdjustBillDueTime applicationId={r.recordId} onSaved={()=>refreshAfterWrite('applications')} /> : null}</div> },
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
