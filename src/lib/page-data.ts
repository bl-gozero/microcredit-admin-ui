import { adminTimeZone, formatAdminTime, formatAdminUnixSeconds, parseAPITime } from './admin-time'
import { h, reactive, shallowReactive, shallowRef, watch } from 'vue'
import { ElMessage, ElMessageBox, ElNotification } from 'element-plus'
import { adminAccount, apiData, canViewPage } from './admin-auth'
import { apiURL } from './api-url'
import type * as Shapes from './mock-data'

interface Row {
  id: number
  code: string
  title: string
  status: string
  canAdjustDueTime?: boolean
  wivlinkPilot?: boolean
  donepaySandboxPayout?: boolean
  donepayFormalPayout?: boolean
  userId: number | null
  userPhone?: string
  parentId: number | null
  applicationCode?: string
  pendingApplication?: boolean
  extensionPayment?: boolean
  amountMinor: number | null
  currency: string
  data: Record<string, unknown>
  createdAt: string
  updatedAt: string
}
interface Page<T> { items: T[]; total: number; pageSize: number }
interface UserRow {
  id: number; realName: string; phone: string; country: string; region: string
  status: string; verificationStatus: string; loanStatus: string; createdAt: string
  creditDevice?: string; initialCreditMinor?: number | null; creditIncreaseMinor?: number; unattributedCreditMinor?: number
  lastLoginAt: string | null; lastLoginIp: string; lastLoginDevice: string
}
type Fixture = typeof Shapes
type Keys = {
  [K in keyof Fixture]: Fixture[K] extends unknown[] ? K : never
}[keyof Fixture]
const empty = <K extends Keys>() => shallowReactive([]) as Fixture[K]
export const products = shallowReactive<(Fixture['products'][number]&{contractTemplate:string})[]>([]), users = shallowReactive<User[]>([])
export const applications = shallowReactive<(Omit<Fixture['applications'][number],'result'|'status'>&{productId:string;recordId:number;flowVersion:number;status:string;canAdjustDueTime?:boolean})[]>([])
export const verifications = shallowReactive<(Omit<Fixture['verifications'][number],'status'> & {
  status: string; state: string; reason: string; reviewedAt: string
  photoKinds: Array<'front' | 'back' | 'selfie'>
})[]>([]), contracts = empty<'contracts'>(), contractTemplates = empty<'contractTemplates'>()
export const disbursements = shallowReactive<(Fixture['disbursements'][number]&{applicationId:number|null;disbursementCode:string;wivlinkPilot?:boolean;donepaySandboxPayout?:boolean;donepayFormalPayout?:boolean})[]>([])
export const repayments = shallowReactive<(Fixture['repayments'][number]&{applicationId:number|null;repaymentCode:string;repaymentType:string;transactionType:string})[]>([])
export const bills = empty<'bills'>()
export const overdueLoans = shallowReactive<(Fixture['overdueLoans'][number]&{id:string})[]>([]), transactions = empty<'transactions'>(), reconAnomalies = empty<'reconAnomalies'>()
type MessageRecipient = { id: string; phone: string }
type MessageRecord = Omit<Fixture['messageRecords'][number], 'status'> & {
  status: string
  userPhone: string
  audience: string
  recipients: MessageRecipient[]
  recipientIds: string
  recipientCount: number | string
}
export const messageTemplates = empty<'messageTemplates'>(), messageRecords = shallowReactive<MessageRecord[]>([]), tickets = empty<'tickets'>()
export const showAnnouncements = false
export const announcements = empty<'announcements'>(), channelStats = empty<'channelStats'>(), admins = empty<'admins'>()
export const roles = shallowReactive<(Fixture['roles'][number]&{id:string})[]>([]), countryConfigs = empty<'countryConfigs'>()
export const operationLogs = shallowReactive<(Fixture['operationLogs'][number] & {
  businessId: string; reason: string; beforeSnapshot: unknown; afterSnapshot: unknown
})[]>([])
export const riskRules = shallowReactive<(Fixture['riskRules'][number] & {recordId:number})[]>([])
export const riskWarnings = empty<'riskWarnings'>(), phoneModels = empty<'phoneModels'>()
export const dashboardTrend = empty<'dashboardTrend'>()
export const systemSettings = reactive<Record<string,unknown>>({})
export const paymentChannels = shallowReactive<{id:number; code:string; name:string; type:string; scope:string; fee:string; enabled:boolean}[]>([])
export const countryOptions = shallowRef<{value:string;label:string}[]>([])
let countryRequest: Promise<void> | undefined
function loadCountryOptions() {
  if (countryOptions.value.length) return Promise.resolve()
  countryRequest ??= fetch(apiURL('public/countries')).then(async result => {
    if (!result.ok) throw new Error('国家及地区目录加载失败')
    const {items} = await result.json() as {items:{code:string;nameZh:string}[]}
    countryOptions.value = items.map(row=>({value:row.code,label:row.nameZh})).sort((a,b)=>a.label.localeCompare(b.label,'zh-CN'))
  }).finally(()=>{countryRequest=undefined})
  return countryRequest
}
export const countryLabel = (value:string) => countryOptions.value.find(option=>option.value===value)?.label ?? value
export const APPLICATION_FLOW = ['已提交', '审核中', '审核通过', '待签署合同', '谷歌授权', '放款处理中', '放款成功'] as const
export const TICKET_CATEGORIES = ['注册登录问题', '身份认证问题', '贷款申请问题', '审核进度问题', '放款问题', '还款问题', '账单问题', '账户安全问题', '投诉及建议'] as const
export const PERMISSION_TYPES = ['菜单权限', '页面访问权限', '数据查看权限', '数据编辑权限', '审核操作权限', '资金操作权限', '数据导出权限']
export type User = Omit<Fixture['users'][number], 'country'> & { country: string; region: string; creditDevice: string; initialCreditMinor: number | null; creditIncreaseMinor: number; unattributedCreditMinor: number }

export const feeConfig = reactive<Fixture['feeConfig']>({
  interestRate:0, serviceFeeRate:0, auditFeeRate:0, penaltyDailyRate:0, liquidatedDailyRate:0, liquidatedCapRate:0, termDays:7,
})
const metric = (): number => Number.NaN
export type OverviewAmounts = {
  currency:string; fundedMinor:number; todayFundedMinor:number; monthFundedMinor:number
  repaidMinor:number; todayRepaidMinor:number; principalMinor:number; balanceMinor:number; overdueMinor:number
}
export const dashboardAmounts=shallowRef<OverviewAmounts[]|null>(null)
export const dashboardError=shallowRef('')
export const dashboardLoading=shallowRef(false)
export const dashboardRange=shallowRef<{from:string;to:string}|null>(null)
export const dashboardStats = reactive({
  users:{total:metric(),today:metric(),week:metric(),month:metric(),verifying:metric(),verified:metric(),restricted:metric()},
  loans:{total:metric(),today:metric(),pending:metric(),approved:metric(),rejected:metric(),disbursed:metric()},
  risk:{overdueCount:metric(),abnormal:metric(),warnings:metric()},
})
const statuses: Record<string,string> = {
  active:'正常', disabled:'已停用', restricted:'受限', closing:'注销中', closed:'已关闭',
  unverified:'未认证', pending:'待审核', reviewing:'审核中', verified:'已认证', rejected:'审核未通过',
  none:'无贷款', repaying:'还款中', overdue:'已逾期', settled:'已结清', submitted:'已提交',authorization_pending:'待审核',
  approved:'审核通过', contract_pending:'待签署合同', signed:'已签署', authorized:'谷歌授权',
  disbursement_failed:'放款失败', funded:'放款成功', open:'待还款', succeeded:'成功', failed:'失败',
  recorded:'成功', posted:'成功', draft:'草稿', shipped:'已发货', withdrawn:'已撤回', resolved:'已解决', allowed:'已放行',
}
const status = (value: string) => statuses[value] ?? value
const date = formatAdminTime
const dueDate = formatAdminUnixSeconds
const text = (value: unknown, fallback='—') => typeof value === 'string' && value ? value : fallback
function loanDevice(data:Row['data']) {
  const model = [data.phoneModelBrand,data.phoneModelName].map(value=>text(value,'')).filter(Boolean).join(' ')
  return model ? [model,text(data.phoneModelStorage,'')].filter(Boolean).join(' ') : text(data.model)
}
const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : Number.NaN
const major = (value:unknown) => number(value)/100
export function currencyDigits(currency:string) {
  // Loan amounts in PKR are stored in hundredths of a rupee.
  if(currency==='PKR')return 2
  return new Intl.NumberFormat('en',{style:'currency',currency}).resolvedOptions().maximumFractionDigits ?? 2
}
function user(row: UserRow) {
  return { creditDevice:row.creditDevice || '—',initialCreditMinor:row.initialCreditMinor ?? null,creditIncreaseMinor:row.creditIncreaseMinor ?? 0,unattributedCreditMinor:row.unattributedCreditMinor ?? 0,
    id:String(row.id), name:row.realName || '—', phone:row.phone || '—',
    registeredAt:date(row.createdAt),lastLoginAt:date(row.lastLoginAt),country:row.country||'—',region:row.region||'',
    certStatus:({rejected:'认证失败',reviewing:'人工复核',resubmit_required:'待重新提交'} as Record<string,string>)[row.verificationStatus]??status(row.verificationStatus),
    loanStatus:status(row.loanStatus),accountStatus:row.status==='closed'?'已注销':status(row.status),device:row.lastLoginDevice||'—',ip:row.lastLoginIp||'—',channel:'—' }
}
const asText = (value:unknown) => value == null ? '—' : typeof value === 'string' ? value : JSON.stringify(value)
const raw = new Map<string,Row[]>()
let loadedUsers:UserRow[]=[]
function setUsers(rows:UserRow[]) {
  loadedUsers=rows
  replace(users,rows.map(user))
}
watch(adminTimeZone,()=>{
  setUsers(loadedUsers)
  for (const [key,rows] of raw) adapt(key,rows)
})
export interface FinanceAmounts {
  currency:string
  outstandingPrincipalMinor:number
  interestMinor:number
  serviceMinor:number
  auditMinor:number
  overdueMinor:number
  penaltyMinor:number
  days:{date:string;disbursedMinor:number;repaidMinor:number}[]
}
export const financeSummary = shallowRef<FinanceAmounts[] | null>(null)
function repaymentLabel(config?:Record<string,unknown>) {
  if(config?.repayment==='等额本金分期') {
    return Array.isArray(config.installmentSchedule)&&config.installmentSchedule.length
      ?'每期还款（自定义计划）':'每期还款（等额本金）'
  }
  return text(config?.repayment,'到期一次性还款')
}
export function billFees(id:string) {
  const values=recordData('bills',id)?.data
  return {interest:major(values?.interestMinor),service:major(values?.serviceMinor),audit:major(values?.auditMinor),days:Number(values?.days??7),repayment:repaymentLabel(values?.terms as Record<string,unknown>|undefined)}
}
const roleLabel: Record<string,string> = {superadmin:'超级管理员',operations:'运营管理员',reviewer:'认证审核员',finance:'财务人员'}

function replace<T>(target:T[], rows:object[]) { target.splice(0,target.length,...rows as T[]) }
function mapRows<T>(target:T[], rows:Row[], map?:(row:Row)=>object) {
  replace(target,rows.map(r => ({
    ...r.data, id:r.code, recordId:r.id, title:r.title, name:r.title, status:status(r.status),
    userId:r.userId == null?'—':String(r.userId), userPhone:r.userPhone??'—', createdAt:date(r.createdAt), updatedAt:date(r.updatedAt), currency:r.currency,
    ...map?.(r),
  })))
}
function adapt(key:string, rows:Row[]) {
  const principal = (r:Row) => major(r.data.principalMinor ?? r.amountMinor)
  const terms = (r:Row) => (r.data.terms ?? {}) as Record<string, unknown>
  const applicationCode = (r:Row) => r.applicationCode || '—'
  const active = (r:Row) => r.status==='active'
  if(key==='disbursements'||key==='repayments'){
    const disbursing=key==='disbursements'
    const queued=(raw.get('applications')??[]).filter(row=>row.status===(disbursing?'authorized':'funded'))
    rows=[...queued.map(row=>({...row,parentId:row.id,applicationCode:row.code,pendingApplication:true,
      amountMinor:typeof row.data.principalMinor==='number'?row.data.principalMinor:row.amountMinor,status:'queued'})),...rows]
  }
  switch(key) {
    case 'products': {
      mapRows(products,rows,r=>({id:String(r.id),type:'现金贷',min:number(r.data.min)/10**currencyDigits(text(r.data.currency,'PKR')),max:number(r.data.max)/10**currencyDigits(text(r.data.currency,'PKR')),term:String(r.data.days??r.data.termDays??7)+'天',
        rate:number(r.data.interestBps)/100,repayment:repaymentLabel(r.data),
        contractTemplate:typeof r.data.contractTemplateId==='number'?text(r.data.contractTemplateName,String(r.data.contractTemplateId)):'',
        status:active(r)?'已上线':r.status==='disabled'?'已下线':status(r.status),sort:number(r.data.sort)}))
      const t=rows.find(active)?.data
      Object.assign(feeConfig,{interestRate:number(t?.interestBps)/100,serviceFeeRate:number(t?.serviceBps)/100,
        auditFeeRate:number(t?.auditBps)/100,penaltyDailyRate:number(t?.overdueBps)/100,
        liquidatedDailyRate:number(t?.penaltyDaily)/10**currencyDigits(text(t?.currency,'PKR')),liquidatedCapRate:number(t?.penaltyCap)/10**currencyDigits(text(t?.currency,'PKR')),termDays:number(t?.termDays??7)})
      break
    }
    case 'applications': mapRows(applications,rows,r=>({userName:r.userPhone??'—',productId:String(r.data.productId??''),flowVersion:number(r.data.flowVersion),canAdjustDueTime:r.canAdjustDueTime,
      status:r.data.flowVersion===2&&r.status==='submitted'?'待审核':r.data.flowVersion===2&&r.status==='authorized'?'待放款':status(r.status),
      product:r.data.productId ? r.data.productId+'-'+text(raw.get('products')?.find(product=>product.id===r.data.productId)?.title,text(r.data.productName)) : '—',amount:principal(r),term:String(r.data.days??r.data.termDays??7)+'天',
      appliedAt:date(r.createdAt),device:loanDevice(r.data),assessedLimit:major(r.data.assessedLimitMinor)}));break
    case 'verification': mapRows(verifications,rows,r=>({id:String(r.id),userName:text(r.data.realName),docType:({passport:'护照','identity-card':'身份证','residence-permit':'居留证'} as Record<string,string>)[text(r.data.documentType)]??text(r.data.documentType),
      submittedAt:date(r.createdAt),reviewer:text(r.data.reviewer),docExpiry:text(r.data.docExpiry),
      photoKinds:(['front','back','selfie'] as const).filter(kind=>Number((r.data.photoIds as Record<string, unknown> | undefined)?.[kind])>0),
      matchResult:text(r.data.matchResult,'未检测'),state:r.status,reason:text(r.data.reason),reviewedAt:date(typeof r.data.reviewedAt==='string'?r.data.reviewedAt:null),
      status:({verified:'审核通过',rejected:'审核失败',reviewing:'人工复核',resubmit_required:'待重新提交'} as Record<string,string>)[r.status]??status(r.status)}));break
    case 'contracts': mapRows(contracts,rows,r=>({id:String(r.id),applicationId:applicationCode(r),amount:principal(r),term:String(r.data.days??r.data.termDays??7)+'天',rate:number(terms(r).interestBps)/100,
      status:r.status==='pending'?'待签署':status(r.status),signedAt:r.status==='signed'?date(r.updatedAt):'—',
      template:typeof r.data.contractTemplateId==='number'?[r.data.contractTemplateId,text(r.data.templateName,'')].filter(Boolean).join(' - '):'—'}));break
    case 'contract-templates':mapRows(contractTemplates,rows,r=>({id:String(r.id),products:text(r.data.products),version:text(r.data.version),
      review:text(r.data.review),status:active(r)?'已启用':status(r.status)}));break
    case 'disbursements':mapRows(disbursements,rows,r=>({loanId:applicationCode(r),disbursementCode:r.pendingApplication?'—':r.code||'—',amount:principal(r),fees:principal(r)-major(r.data.netMinor),
      applicationId:r.parentId,wivlinkPilot:r.wivlinkPilot,donepaySandboxPayout:r.donepaySandboxPayout,donepayFormalPayout:r.donepayFormalPayout,actual:r.status==='queued'?major(r.data.netMinor):r.status==='succeeded'?major(r.amountMinor):0,account:text(r.data.account),appliedAt:date(r.createdAt),
      status:r.status==='succeeded'?'放款成功':r.status==='failed'?'放款失败':r.status==='queued'?'待放款':status(r.status),channel:text(r.data.channel,r.donepaySandboxPayout?'DONEPAY 沙箱':r.donepayFormalPayout?'DONEPAY 正式':'模拟渠道')}));break
    case 'repayments':mapRows(repayments,rows,r=>{
      const completed=r.status==='succeeded'
      const extension=r.extensionPayment===true
      const early=!extension&&completed&&parseAPITime(r.updatedAt)/1000<number(r.data.dueUnix)
      const amount=number(r.amountMinor)/10**currencyDigits(r.currency||'PKR')
      return {applicationId:r.parentId,loanId:applicationCode(r),repaymentCode:r.pendingApplication?'—':r.code||'—',
        transactionType:extension?'展期支付':'还款',due:amount,paid:completed?amount:0,
        paidAt:completed?date(r.updatedAt):'—',method:text(r.data.channel,extension?'模拟支付':'模拟渠道'),txId:text(r.data.transactionId,'—'),
        status:completed?'已还款':r.status==='failed'?'还款失败':r.status==='queued'?'待还款':status(r.status),
        early,repaymentType:extension?'展期支付':completed?(early?'提前还款':'正常还款'):'—'}
    });break
    case 'bills':mapRows(bills,rows,r=>{
      const period=number(r.data.installmentNumber)||1
      return {id:String(r.id),loanId:applicationCode(r),period:`${period}/${number(terms(r).installmentCount)||1}`,principal:major(r.amountMinor),
        interest:period===1?major(r.data.interestMinor):0,otherFees:period===1?major(r.data.serviceMinor)+major(r.data.auditMinor):0,
        total:major(r.amountMinor)+major(r.data.billOverdueMinor)+major(r.data.billPenaltyMinor),dueDate:dueDate(number(r.data.dueUnix)),
        status:r.status==='open'&&number(r.data.dueUnix)<Date.now()/1000?'已逾期':status(r.status)}
    });break
    case 'overdue':mapRows(overdueLoans,rows,r=>{
      const days=Math.max(1,Math.ceil((Date.now()/1000-number(r.data.dueUnix))/86400))
      const p=major(r.amountMinor), t=terms(r), penalty=major(r.data.billOverdueMinor), liquidated=major(r.data.billPenaltyMinor)
      return {id:String(r.id),userName:r.userPhone??'—',loanId:applicationCode(r),dueDate:dueDate(number(r.data.dueUnix)),days,principal:p,penalty,liquidated,
        total:p+penalty+liquidated,level:liquidated>=major(t.penaltyCap)?'封顶':days<=3?'逾期初期':'逾期中期',status:r.data.reminded?'已提醒':'待处理',device:loanDevice(r.data)}
    });break
    case 'finance':mapRows(transactions,rows,r=>({id:String(r.id),bizId:applicationCode(r),type:(r.amountMinor??0)<0?'贷款放款':'用户还款',
      amount:Math.abs(major(r.amountMinor)),direction:(r.amountMinor??0)<0?'支出':'收入',time:date(r.createdAt),channel:'模拟渠道'}));break
    case 'reconciliation':mapRows(reconAnomalies,rows,r=>({id:String(r.id),date:date(r.createdAt),type:text(r.data.type),bizId:r.parentId == null ? '—' : String(r.parentId),
      internal:major(r.data.internalMinor),channel:major(r.data.channelMinor),diff:major(r.data.diffMinor),status:r.status==='resolved'?'已解决':'待处理'}));break
    case 'message-templates':mapRows(messageTemplates,rows,r=>({id:String(r.id),trigger:text(r.data.trigger),channel:Array.isArray(r.data.channels) ? r.data.channels.map(value=>(({inbox:"站内信",sms:"短信",push:"系统通知"} as Record<string,string>)[String(value)] ?? String(value))).join("、") : text(r.data.channel,"站内信"),status:active(r)?'已启用':status(r.status)}));break
    case 'messages': {
      const batches = new Map<string, MessageRecipient[]>()
      const records: MessageRecord[] = []
      for (const row of rows) {
        const recipient = row.userId == null ? null : { id: String(row.userId), phone: row.userPhone || '—' }
        const batchId = recipient && typeof row.data.batchId === 'string' ? row.data.batchId : ''
        let recipients = batchId ? batches.get(batchId) : undefined
        if (recipients && recipient) {
          recipients.push(recipient)
          continue
        }
        recipients = recipient ? [recipient] : []
        if (batchId) batches.set(batchId, recipients)
        const broadcast = ['system', 'loan'].includes(String(row.data.category)) && row.userId == null
        records.push({
          id: String(row.id), type: row.title, sentAt: date(row.createdAt),
          channel: text(row.data.channel, '模拟渠道'),
          audience: broadcast ? '系统' : recipient ? '个人' : '—',
          category: row.data.category === 'system' ? '普通' : row.data.category === 'loan' ? '贷／还款' : '—',
          status: row.status === 'succeeded' ? '发送成功' : row.status === 'failed' ? '发送失败' : status(row.status),
          reason: text(row.data.reason),
          userId: broadcast ? '全部用户' : recipient?.id ?? text(row.data.targets),
          userPhone: recipient?.phone ?? '—',
          recipients, recipientIds: '', recipientCount: broadcast ? '全部用户' : '—',
        })
      }
      for (const record of records) {
        const { recipients } = record
        if (recipients.length) {
          record.recipientIds = recipients.map(recipient => recipient.id).join(', ')
          record.recipientCount = recipients.length
        }
        if (recipients.length > 1) {
          record.userId = `共 ${recipients.length} 人`
          record.userPhone = '—'
        }
      }
      messageRecords.splice(0, messageRecords.length, ...records)
      break
    }
    case 'support':mapRows(tickets,rows,r=>({id:String(r.id),category:text(r.data.category),priority:text(r.data.priority),assignee:text(r.data.assignee),status:r.status==='resolved'?'已解决':r.status==='closed'?'已关闭':r.status==='pending'?'待处理':'处理中'}));break
    case 'operations':mapRows(announcements,rows,r=>({id:String(r.id),type:text(r.data.type),author:text(r.data.author),
      publishedAt:['active','withdrawn'].includes(r.status)?date(text(r.data.publishedAt,r.updatedAt)):'—',
      status:r.status==='active'?'已发布':r.status==='pending'?'待发布':status(r.status)}));break
    case 'admins': {
      mapRows(admins,rows,r=>({account:r.title,role:text(r.data.roleName,roleLabel[r.status]??r.status),status:r.data.accountStatus==='disabled'?'已停用':'正常',lastLogin:'—',ip:'—'}))
      const current=adminAccount.value
      if(current?.username==='admin'&&!admins.some(a=>a.account===current.username)) admins.unshift({
        id:String(current.id),name:current.username,account:current.username,role:'超级管理员',status:'正常',lastLogin:'—',ip:'—',
      })
      break
    }
    case 'roles':mapRows(roles,rows,r=>({name:r.title,desc:text(r.data.description),members:admins.filter(a=>a.role===r.title).length,
      perms:r.code==='superadmin'?PERMISSION_TYPES:[...(raw.get('permissions')??[]).some(p=>p.data.role===r.code&&p.data.action==='read')?['数据查看权限']:[],
        ...(raw.get('permissions')??[]).some(p=>p.data.role===r.code&&p.data.action==='write')?['数据编辑权限']:[]]}));break
    case 'audit':mapRows(operationLogs,rows,r=>({id:String(r.id),operator:text(r.data.actor),time:date(r.createdAt),module:text(r.data.resource),
      businessId:asText(r.data.id),reason:text(r.data.reason),content:text(r.data.action)||text(r.data.reason),before:asText(r.data.before),after:asText(r.data.after),
      beforeSnapshot:r.data.before,afterSnapshot:r.data.after,ip:text(r.data.ip),device:text(r.data.device),result:status(r.status)||'—'}));break
    case 'regions':mapRows(countryConfigs,rows,r=>({code:r.code,lang:text(r.data.lang),currency:text(r.data.currency),
      dateFormat:text(r.data.dateFormat),tz:text(r.data.tz),products:number(r.data.products),enabled:active(r)}));break
    case 'settings':
      Object.keys(systemSettings).forEach(key=>delete systemSettings[key])
      Object.assign(systemSettings,rows.find(r=>r.code==='platform')?.data);break
    case 'payment-channels':
      replace(paymentChannels,rows.map(r=>({
        id:r.id,code:r.code,name:r.title,type:text(r.data.type),scope:text(r.data.scope),fee:text(r.data.fee),enabled:active(r),
      })));break
    case 'risk':mapRows(riskRules,rows.filter(r=>(r.data.kind==='rule'||!r.data.kind)&&r.status!=='deleted'),r=>({id:String(r.id),desc:text(r.data.description),action:text(r.data.action),
      hits:number(r.data.hits),enabled:active(r)}));mapRows(riskWarnings,rows.filter(r=>r.data.kind==='warning'),r=>({
      id:String(r.id),rule:text(r.data.rule),level:text(r.data.level),time:date(r.createdAt),status:r.status==='rejected'?'已拒绝':r.status==='allowed'?'已放行':'待复核'}));break
    case 'phone-models':mapRows(phoneModels,rows,r=>({id:String(r.id),brand:text(r.data.brand),model:text(r.data.model,r.title),
      storage:text(r.data.storage),limit:major(r.data.limit),enabled:active(r),status:active(r)?'已启用':'已停用'}));break
  }
}

export async function loadAll<T>(path:string,query:Record<string,string>={}) {
  const params = new URLSearchParams(query)
  const items:T[]=[]
  for (let page=1;;page++) {
    params.set('page',String(page))
    const result=await apiData<Page<T>>(path+'?'+params)
    items.push(...result.items)
    if (!result.items.length || page*result.pageSize>=result.total) return items
  }
}

export async function searchBusinessUsers(resource:string, value:string) {
  if (resource==='users') {
    const rows=await loadAll<UserRow>('users',{search:value})
    return new Set(rows.map(row=>String(row.id)))
  }
  const sources = resource==='disbursements'||resource==='repayments'
    ? [resource,'applications'].filter(key=>canViewPage('/'+key))
    : [resource]
  const results=await Promise.all(sources.map(key=>loadAll<Row>(key,{userSearch:value})))
  return new Set(results.flat().map(row=>String(row.userId)))
}

let overviewSequence = 0
let lastOverviewRequest = {from:'',to:''}

export async function reloadOverview(from:string,to:string) {
  const sequence=++overviewSequence
  lastOverviewRequest={from,to}
  dashboardLoading.value=true
  dashboardError.value=''
  const params=new URLSearchParams(from&&to?{from,to}:{})
  try {
    const [users,business]=await Promise.all([
      apiData<{total:number;daily:number;weekly:number;monthly:number;verified:number;verificationSubmitted:number;restricted:number;trend:{date:string;count:number}[]}>('overview?'+params),
      apiData<{snapshot:{loans:typeof dashboardStats.loans;risk:typeof dashboardStats.risk;amounts:OverviewAmounts[]};
        trend:{date:string;applications:number;disbursedMinor:number|null;repaidMinor:number|null;approvalRate:number|null;overdueRate:number|null}[]}>('demo-overview?'+params),
    ])
    if(sequence!==overviewSequence)return
    const registration=new Map(users.trend.map(row=>[row.date,row.count]))
    Object.assign(dashboardStats.users,{total:users.total,today:users.daily,week:users.weekly,month:users.monthly,verifying:users.verificationSubmitted,verified:users.verified,restricted:users.restricted})
    Object.assign(dashboardStats.loans,business.snapshot.loans)
    Object.assign(dashboardStats.risk,business.snapshot.risk)
    dashboardAmounts.value=business.snapshot.amounts
    replace(dashboardTrend,business.trend.map(row=>({
      date:row.date.slice(5),newUsers:registration.get(row.date),applications:row.applications,
      disbursed:row.disbursedMinor===null?undefined:major(row.disbursedMinor),
      repaid:row.repaidMinor===null?undefined:major(row.repaidMinor),
      approvalRate:row.approvalRate??undefined,overdueRate:row.overdueRate??undefined,
    })))
    const first=business.trend[0]
    const last=business.trend[business.trend.length-1]
    dashboardRange.value=first&&last?{from:first.date,to:last.date}:null
  } catch(error) {
    if(sequence===overviewSequence)dashboardError.value=error instanceof Error?error.message:'无法加载统计'
  } finally {
    if(sequence===overviewSequence)dashboardLoading.value=false
  }
}

export function retryOverview() {
  return reloadOverview(lastOverviewRequest.from,lastOverviewRequest.to)
}

const routes:Record<string,string[]> = {
  users:['users','country-directory'],applications:['applications','products','users'],bills:['bills','products'],
  contracts:['contracts','contract-templates'],disbursements:['applications','disbursements'],finance:['finance','reconciliation','finance-summary'],
  messages:['messages','message-templates'],operations:showAnnouncements?['operations']:[],overdue:['overdue','products','users'],
  permissions:['admins','permissions','roles','audit'],products:['products'],repayments:['applications','repayments'],
  review:['phone-models'],risk:['risk'],settings:['regions','settings','payment-channels'],support:['support'],verification:['verification','users'],
}

let pageSequence = 0
export async function loadPageData(path:string) {
  const sequence=++pageSequence
  const current=()=>sequence===pageSequence
  const [,page='',id]=path.split('/')
  const userScopedResources = ['applications', 'verification']
  const requested = page==='users' && id ? ['user-detail','applications','verification','products','country-directory'] : routes[page] ?? (page===''?['overview']:[])
  const keys = requested.filter(key=>{
    const optional = (key==='users' && page!=='users') || (key==='products' && page!=='products') ||
      (page==='users' && id && userScopedResources.includes(key))
    if(!optional || canViewPage('/'+key))return true
    if(key==='users')setUsers([])
    else{raw.delete(key);adapt(key,[])}
    return false
  })
  const result=await Promise.allSettled(keys.map(async key=>{
    if (key==='overview') return reloadOverview('','')
    if (key==='country-directory') return loadCountryOptions()
    if (key==='finance-summary') {
      financeSummary.value=null
      const result=await apiData<{items:FinanceAmounts[]}>('finance/summary')
      if(current()) financeSummary.value=result.items
      return
    }
    if (key==='users') {
      const rows=await loadAll<UserRow>('users').catch(error=>{if(current())setUsers([]);throw error})
      if(current())setUsers(rows)
      return
    }
    if (key==='user-detail') {
      const row=await apiData<UserRow>('users/'+encodeURIComponent(id)).catch(error=>{if(current())setUsers([]);throw error})
      if(current())setUsers([row])
      return
    }
    try {
      const filters: Record<string,string> = id && page==='users' && userScopedResources.includes(key) ? { userId: id } : {}
      const rows=await loadResourceRows(key,filters)
      if(current())raw.set(key,rows)
    } catch(error){if(current())raw.set(key,[]);throw error}
  }))
  if(!current())return
  keys.forEach(key=>{const rows=raw.get(key);if(rows)adapt(key,rows)})
  for(let i=0;i<result.length;i++){
    const entry=result[i]
    if(entry.status==='rejected') {
      if(page==='permissions') throw entry.reason
      ElMessage.error(entry.reason instanceof Error?entry.reason.message:'无法加载后台数据')
    }
  }
}

export async function mutateRow(key:string,id:string,action:'PATCH'|'POST',suffix:string,payload:object) {
  const row=primaryIDKeys.has(key)?recordData(key,id):raw.get(key)?.find(r=>r.code===id || String(r.id)===id)
  if (!row) throw new Error('该记录不存在')
  return apiData('demo/'+key+'/'+row.id+suffix,action,payload)
}
export function announcementBody(id:string) {
  return text(raw.get('operations')?.find(row=>String(row.id)===id)?.data.content)
}
export async function editAnnouncement(id:string, payload:{title:string; reason:string; data:{type:string; content:string}}) {
  const saved = await apiData<Row>('operations/' + encodeURIComponent(id), 'PATCH', payload)
  const rows = (raw.get('operations') ?? []).map(value => value.id === saved.id ? saved : value)
  raw.set('operations', rows)
  adapt('operations', rows)
}
export async function publishAnnouncement(id:string,reason:string) {
  await apiData('operations/'+encodeURIComponent(id)+'/publish','POST',{reason})
}
export async function withdrawAnnouncement(id:string,reason:string) {
  await apiData('operations/'+encodeURIComponent(id)+'/withdraw','POST',{reason})
  await refreshAfterWrite('operations')
}
export async function updateRecordStatus(key:string,id:string,status:string,reason:string) {
  const row=raw.get(key)?.find(r=>r.code===id || String(r.id)===id)
  if (!row) throw new Error('该记录不存在')
  const saved=await apiData<Row>('demo/'+key+'/'+row.id,'PATCH',{
    code:row.code,title:row.title,data:row.data,status,reason,
  })
  const rows=raw.get(key)!.map(r=>r.id===saved.id?saved:r)
  raw.set(key,rows)
  adapt(key,rows)
}
export async function loadPhoneModel(id:string) {
  return apiData<Row>('phone-models/'+encodeURIComponent(id))
}
export async function loadProduct(id:string) {
  return apiData<Row>('products/'+encodeURIComponent(id))
}
export async function saveProductProfile(id:number,profile:object) {
  const saved=await apiData<Row>('products/'+id+'/profile','PATCH',profile)
  const rows=(raw.get('products')??[]).map(row=>row.id===saved.id?saved:row)
  raw.set('products',rows)
  adapt('products',rows)
}
async function loadResourceRows(key:string, filters:Record<string,string>={}) {
  const records=loadAll<Row>('demo/'+key,filters)
  if(key!=='repayments')return records
  const [repayments,extensions]=await Promise.all([records,loadAll<Row>('demo/repayments/extensions')])
  return [...repayments,...extensions.map(row=>({...row,extensionPayment:true}))]
    .sort((a,b)=>parseAPITime(b.createdAt)-parseAPITime(a.createdAt))
}

export async function reloadResource(key:string) {
  const rows=await loadResourceRows(key)
  raw.set(key,rows)
  adapt(key,rows)
  if(key==='permissions')adapt('roles',raw.get('roles')??[])
  if(key==='applications') for(const linked of ['disbursements','repayments']) {
    const records=raw.get(linked)
    if(records)adapt(linked,records)
  }
}
const primaryIDKeys = new Set(['products','contracts','contract-templates','message-templates','support','reconciliation','messages','risk','bills','overdue'])

export function recordData(key:string, identifier:string|number) {
  return raw.get(key)?.find(row=>{
    if(typeof identifier==='number') return row.id===identifier
    return primaryIDKeys.has(key)?String(row.id)===identifier:row.code===identifier
  })
}

export async function refreshAfterWrite(...keys:string[]) {
  await refreshWrittenResources('已保存，刷新失败',...keys)
}

export async function saveSystemConfig(resource:'regions'|'payment-channels', path:string, method:'POST'|'PATCH', data:object) {
  const saved = await apiData<Row>(path, method, data)
  const rows = (raw.get(resource) ?? []).filter(row => row.id !== saved.id)
  if (saved.status !== 'deleted') rows.push(saved)
  rows.sort((a,b) => b.id-a.id)
  raw.set(resource,rows)
  adapt(resource,rows)
  void refreshAfterWrite(resource)
}

export async function refreshWrittenResources(failureTitle:string,...keys:string[]) {
  try {
    await Promise.all(keys.map(reloadResource))
    return true
  } catch {
    const notice=ElNotification({
      title:failureTitle,
      message:h('button',{class:'underline',onClick:()=>{notice.close();void refreshWrittenResources(failureTitle,...keys)}},'重试刷新'),
      duration:0,
    })
    return false
  }
}

export async function saveRecordData(key:string, code:string, data:object, reason:string, title?:string, status?:string) {
  const row=recordData(key,code)
  if(!row) throw new Error('记录不存在，请刷新列表')
  await apiData(key+'/'+row.id,'PATCH',{...(primaryIDKeys.has(key)?{}:{code:row.code}),title:title??row.title,status:status??row.status,data:{...row.data,...data},reason})
  await refreshAfterWrite(key)
}

export async function runRecordAction(key:string, identifier:string|number, action:string, reason:string, extra:object={}) {
  const row=recordData(key,identifier)
  if(!row) throw new Error('记录不存在，请刷新列表')
  await apiData(key+'/'+row.id+'/'+action,'POST',{reason,...extra})
  await refreshAfterWrite(key)
}

export async function setRiskRuleStatus(id:number, enabled:boolean, reason:string) {
  const saved = await apiData<Row>('risk/'+id+'/status','POST',{reason,status:enabled?'active':'disabled'})
  const rows = (raw.get('risk') ?? []).map(row=>row.id===saved.id?saved:row)
  raw.set('risk',rows)
  adapt('risk',rows)
  await refreshAfterWrite('risk')
}

export async function runLinkedLoanAction(key:'disbursements'|'repayments', applicationId:number|null, action:string, reason:string) {
  if(!applicationId) throw new Error('找不到关联贷款申请')
  await apiData('applications/'+applicationId+'/actions','POST',{action,reason})
  await refreshAfterWrite('applications',key)
}

export async function confirmChange(action:(reason:string)=>Promise<void>) {
  try {
    await ElMessageBox.confirm('确认执行此变更？','确认变更',{type:'warning'})
  } catch {return}
  try {await action('')} catch(error) {ElMessage.error(error instanceof Error?error.message:'操作失败')}
}

export function rolePermissionRows(role:string) {
  return (raw.get('permissions')??[]).filter(row=>row.data.role===role)
}
