function createRandom(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

const rand = createRandom(20260112)
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]
const between = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min
const pad = (n: number, len = 2) => String(n).padStart(len, '0')

const BASE = new Date('2026-01-12T10:00:00')
function dateOffset(days: number, withTime = true) {
  const d = new Date(BASE.getTime() - days * 86400000 - between(0, 600) * 60000)
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  return withTime ? `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}` : date
}
function futureDate(days: number) {
  const d = new Date(BASE.getTime() + days * 86400000)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const FIRST = ['Maria', 'Juan', 'Ana', 'Jose', 'Rosa', 'Carlos', 'Liza', 'Mark', 'Grace', 'Paolo', 'Siti', 'Budi', 'Dewi', 'Rizal', 'Ahmed', 'Fatima']
const LAST = ['Santos', 'Reyes', 'Cruz', 'Garcia', 'Mendoza', 'Torres', 'Ramos', 'Aquino', 'Wijaya', 'Hidayat', 'Khan', 'Lopez']
export const COUNTRIES = ['菲律宾', '印度尼西亚', '墨西哥', '巴基斯坦', '尼日利亚'] as const
const CHANNELS = ['Google Ads', 'Facebook', 'TikTok', '自然流量', '地推合作', '老带新']

export const DEVICES = [
  { brand: 'Samsung', model: 'Galaxy S24 Ultra', year: 2024, storage: '256GB', limit: 5000 },
  { brand: 'Samsung', model: 'Galaxy A55', year: 2024, storage: '128GB', limit: 2000 },
  { brand: 'Samsung', model: 'Galaxy A15', year: 2023, storage: '128GB', limit: 1000 },
  { brand: 'Apple', model: 'iPhone 15 Pro', year: 2023, storage: '256GB', limit: 6000 },
  { brand: 'Apple', model: 'iPhone 13', year: 2021, storage: '128GB', limit: 3000 },
  { brand: 'Apple', model: 'iPhone 11', year: 2019, storage: '64GB', limit: 1500 },
  { brand: 'Xiaomi', model: 'Redmi Note 13', year: 2024, storage: '128GB', limit: 1200 },
  { brand: 'Xiaomi', model: 'Xiaomi 14', year: 2024, storage: '256GB', limit: 4000 },
  { brand: 'OPPO', model: 'Reno 11', year: 2024, storage: '256GB', limit: 2200 },
  { brand: 'OPPO', model: 'A78', year: 2023, storage: '128GB', limit: 900 },
  { brand: 'vivo', model: 'V30', year: 2024, storage: '256GB', limit: 2300 },
  { brand: 'vivo', model: 'Y36', year: 2023, storage: '128GB', limit: 800 },
  { brand: 'realme', model: 'C67', year: 2023, storage: '128GB', limit: 700 },
  { brand: 'Infinix', model: 'Hot 40', year: 2023, storage: '128GB', limit: 600 },
  { brand: 'TECNO', model: 'Spark 20', year: 2023, storage: '128GB', limit: 600 },
  { brand: 'Huawei', model: 'nova 12', year: 2024, storage: '256GB', limit: 2000 },
]

export const phoneModels = DEVICES.map((d, i) => ({
  id: `PM${pad(i + 1, 4)}`,
  ...d,
  matched: between(20, 900),
  status: i === 13 ? '已停用' : '已启用',
  updatedAt: dateOffset(between(1, 60)),
}))

export const feeConfig = {
  interestRate: 10,
  serviceFeeRate: 6,
  auditFeeRate: 4,
  penaltyDailyRate: 5,
  liquidatedDailyRate: 2,
  liquidatedCapRate: 30,
  termDays: 7,
}

export const users = Array.from({ length: 48 }, (_, i) => {
  const device = pick(DEVICES)
  const cert = pick(['未认证', '审核中', '已认证', '已认证', '已认证', '认证失败'] as const)
  const loan = cert === '已认证' ? pick(['无贷款', '审核中', '还款中', '还款中', '已逾期', '已结清'] as const) : '无贷款'
  return {
    id: `U${100231 + i * 7}`,
    name: `${pick(FIRST)} ${pick(LAST)}`,
    phone: `+63 9${between(10, 99)} ${between(100, 999)} ${between(1000, 9999)}`,
    email: `user${100231 + i * 7}@mail.com`,
    registeredAt: dateOffset(between(0, 120)),
    lastLoginAt: dateOffset(between(0, 5)),
    country: pick(COUNTRIES),
    certStatus: cert,
    loanStatus: loan,
    accountStatus: pick(['正常', '正常', '正常', '正常', '受限', '注销中'] as const),
    device: `${device.brand} ${device.model}`,
    ip: `${between(100, 223)}.${between(0, 255)}.${between(0, 255)}.${between(1, 254)}`,
    channel: pick(CHANNELS),
  }
})

export type User = (typeof users)[number]

const PRODUCTS = ['7天极速贷', '新客专享贷', '复借提额贷']

export const products = [
  { id: 'P0001', name: '7天极速贷', type: '现金贷', min: 500, max: 6000, term: '7天', rate: 10, repayment: '到期一次性还款', status: '已上线', createdAt: '2025-10-08 09:20', sort: 1 },
  { id: 'P0002', name: '新客专享贷', type: '现金贷', min: 300, max: 2000, term: '7天', rate: 8, repayment: '到期一次性还款', status: '已上线', createdAt: '2025-11-02 14:12', sort: 2 },
  { id: 'P0003', name: '复借提额贷', type: '现金贷', min: 1000, max: 8000, term: '7天', rate: 9, repayment: '到期一次性还款', status: '待审核', createdAt: '2025-12-20 11:05', sort: 3 },
  { id: 'P0004', name: '节日特惠贷', type: '活动产品', min: 500, max: 3000, term: '7天', rate: 7, repayment: '到期一次性还款', status: '草稿', createdAt: '2026-01-05 16:40', sort: 4 },
  { id: 'P0005', name: '旧版小额贷', type: '现金贷', min: 200, max: 1000, term: '7天', rate: 12, repayment: '到期一次性还款', status: '已下线', createdAt: '2025-06-15 10:00', sort: 5 },
]

export const APPLICATION_FLOW = ['已提交', '审核中', '审核通过', '待签署合同', '谷歌授权', '放款处理中', '放款成功'] as const

export const applications = Array.from({ length: 36 }, (_, i) => {
  const u = users[i % users.length]
  const device = DEVICES.find((d) => `${d.brand} ${d.model}` === u.device) ?? DEVICES[0]
  const status = pick(['已提交', '审核中', '待补充资料', '审核通过', '审核未通过', '待签署合同', '谷歌授权', '放款处理中', '放款成功', '放款成功', '放款成功', '已取消'] as const)
  const amount = Math.min(device.limit, between(5, 50) * 100)
  return {
    id: `A2026${pad(1120 - i * 3, 5)}`,
    userId: u.id,
    userName: u.name,
    product: pick(PRODUCTS),
    amount,
    term: '7天',
    appliedAt: dateOffset(Math.floor(i / 3)),
    status,
    result: status === '审核未通过' ? '未通过' : ['已提交', '审核中', '待补充资料'].includes(status) ? '—' : '通过',
    device: u.device,
    assessedLimit: device.limit,
  }
})

export const verifications = users.slice(0, 24).map((u, i) => ({
  id: `V${pad(5000 + i, 6)}`,
  userId: u.id,
  userName: u.name,
  docType: pick(['身份证', '护照', '驾驶证', 'UMID'] as const),
  submittedAt: dateOffset(Math.floor(i / 2)),
  status: pick(['待审核', '待审核', '审核中', '审核通过', '审核通过', '审核失败', '人工复核'] as const),
  reviewer: pick(['—', '王敏', '李娜', '陈涛']),
  faceScore: between(62, 99),
  docExpiry: futureDate(between(200, 2400)),
  matchResult: pick(['一致', '一致', '一致', '姓名不一致', '证件号模糊']),
}))

export const contracts = applications
  .filter((a) => ['待签署合同', '谷歌授权', '放款处理中', '放款成功'].includes(a.status))
  .map((a, i) => ({
    id: `C2026${pad(880 - i, 5)}`,
    applicationId: a.id,
    userId: a.userId,
    amount: a.amount,
    term: a.term,
    rate: 10,
    status: a.status === '待签署合同' ? '待签署' : '已签署',
    signedAt: a.status === '待签署合同' ? '—' : a.appliedAt,
    template: 'TPL-7D-v3',
  }))

export const contractTemplates = [
  { id: 'TPL-7D-v3', name: '7天现金贷借款协议', products: '7天极速贷、复借提额贷', version: 'v3.2', status: '已启用', review: '已审核', updatedAt: '2025-12-28 10:12' },
  { id: 'TPL-NEW-v2', name: '新客专享借款协议', products: '新客专享贷', version: 'v2.0', status: '已启用', review: '已审核', updatedAt: '2025-11-30 15:40' },
  { id: 'TPL-AUTH-v1', name: '设备授权与数据使用协议', products: '全部产品', version: 'v1.4', status: '已启用', review: '已审核', updatedAt: '2025-12-02 09:05' },
  { id: 'TPL-FEST-v1', name: '节日特惠借款协议', products: '节日特惠贷', version: 'v1.0', status: '已停用', review: '待审核', updatedAt: '2026-01-06 11:30' },
]

export const disbursements = applications
  .filter((a) => ['放款处理中', '放款成功', '谷歌授权'].includes(a.status))
  .concat(applications.slice(0, 4))
  .map((a, i) => {
    const fees = Math.round(a.amount * 0.2)
    return {
      id: `D2026${pad(660 - i, 5)}`,
      loanId: `L${a.id.slice(1)}`,
      userId: a.userId,
      amount: a.amount,
      fees,
      actual: a.amount - fees,
      account: `GCash ****${between(1000, 9999)}`,
      appliedAt: a.appliedAt,
      status: a.status === '放款成功' ? '放款成功' : a.status === '放款处理中' ? '放款处理中' : pick(['待放款', '放款失败', '已取消'] as const),
      channel: pick(['GCash', 'Maya', '银行转账']),
    }
  })

export const repayments = Array.from({ length: 30 }, (_, i) => {
  const due = between(5, 50) * 100
  const status = pick(['已还款', '已还款', '已还款', '处理中', '待还款', '还款失败', '已逾期', '已退款'] as const)
  return {
    id: `R2026${pad(990 - i, 5)}`,
    userId: users[(i * 3) % users.length].id,
    loanId: `L2026${pad(1000 - i * 5, 5)}`,
    due,
    paid: ['已还款', '已退款'].includes(status) ? due : status === '处理中' ? due : 0,
    paidAt: ['待还款', '已逾期'].includes(status) ? '—' : dateOffset(Math.floor(i / 2)),
    method: pick(['GCash', 'Maya', '7-Eleven', '银行转账']),
    txId: ['待还款', '已逾期'].includes(status) ? '—' : `TX${between(10000000, 99999999)}`,
    status,
    early: rand() > 0.75,
  }
})

export const overdueLoans = Array.from({ length: 18 }, (_, i) => {
  const principal = between(5, 40) * 100
  const days = between(1, 16)
  const penalty = principal * (feeConfig.penaltyDailyRate / 100) * days
  const liquidated = Math.min(principal * (feeConfig.liquidatedDailyRate / 100) * days, principal * (feeConfig.liquidatedCapRate / 100))
  const capped = liquidated >= principal * (feeConfig.liquidatedCapRate / 100)
  const u = users[(i * 5 + 2) % users.length]
  return {
    userId: u.id,
    userName: u.name,
    loanId: `L2026${pad(800 - i * 7, 5)}`,
    dueDate: dateOffset(days, false),
    days,
    principal,
    penalty,
    liquidated,
    total: principal + penalty + liquidated,
    level: capped ? '封顶' : days <= 3 ? '逾期初期' : '逾期中期',
    status: pick(['待处理', '已提醒', '已提醒', '已锁机', '协商中'] as const),
    device: u.device,
  }
})

export const bills = Array.from({ length: 28 }, (_, i) => {
  const principal = between(5, 50) * 100
  const status = pick(['待还款', '已结清', '已结清', '已逾期', '部分还款'] as const)
  return {
    id: `B2026${pad(1500 - i, 5)}`,
    userId: users[(i * 2) % users.length].id,
    loanId: `L2026${pad(1000 - i * 4, 5)}`,
    period: '1/1',
    principal,
    interest: principal * 0.1,
    otherFees: principal * 0.1,
    total: principal,
    dueDate: status === '待还款' ? futureDate(between(0, 7)) : dateOffset(between(1, 30), false),
    status,
  }
})

export const transactions = Array.from({ length: 32 }, (_, i) => {
  const type = pick(['贷款放款', '用户还款', '用户还款', '提前还款', '退款', '支付手续费'] as const)
  return {
    id: `T${between(100000000, 999999999)}`,
    bizId: type === '贷款放款' ? `D2026${pad(660 - i, 5)}` : `R2026${pad(990 - i, 5)}`,
    userId: users[(i * 7) % users.length].id,
    type,
    amount: type === '支付手续费' ? between(5, 40) : between(5, 50) * 100,
    direction: type === '贷款放款' || type === '退款' || type === '支付手续费' ? '支出' : '收入',
    time: dateOffset(Math.floor(i / 3)),
    channel: pick(['GCash', 'Maya', '7-Eleven', '银行转账']),
    status: pick(['成功', '成功', '成功', '处理中', '失败'] as const),
    voucher: `VCH-${between(10000, 99999)}`,
  }
})

export const reconAnomalies = [
  { id: 'RC-0112-01', date: '2026-01-11', type: '渠道成功/内部失败', bizId: 'R202600972', internal: 1500, channel: 1500, diff: 0, status: '待处理' },
  { id: 'RC-0112-02', date: '2026-01-11', type: '金额不一致', bizId: 'D202600641', internal: 2400, channel: 2380, diff: -20, status: '待处理' },
  { id: 'RC-0111-03', date: '2026-01-10', type: '重复扣款', bizId: 'R202600955', internal: 800, channel: 1600, diff: 800, status: '处理中' },
  { id: 'RC-0110-01', date: '2026-01-09', type: '内部成功/渠道无记录', bizId: 'D202600622', internal: 3000, channel: 0, diff: -3000, status: '已解决' },
  { id: 'RC-0109-02', date: '2026-01-08', type: '金额不一致', bizId: 'R202600930', internal: 1200, channel: 1210, diff: 10, status: '已解决' },
]

export const messageTemplates = [
  ['注册成功通知', '系统自动', '短信 / 推送'],
  ['身份认证通知', '系统自动', '推送'],
  ['贷款审核通知', '系统自动', '短信 / 推送'],
  ['合同签署通知', '系统自动', '推送'],
  ['放款成功通知', '系统自动', '短信 / 推送'],
  ['还款提醒', '定时发送', '短信 / 推送 / 邮件'],
  ['还款成功通知', '系统自动', '推送'],
  ['还款失败通知', '系统自动', '短信 / 推送'],
  ['账户安全通知', '系统自动', '短信 / 邮件'],
].map(([name, trigger, channel], i) => ({
  id: `MT${pad(i + 1, 3)}`,
  name,
  trigger,
  channel,
  status: i === 8 ? '已停用' : '已启用',
  updatedAt: dateOffset(between(2, 40)),
}))

export const messageRecords = Array.from({ length: 24 }, (_, i) => {
  const status = pick(['发送成功', '发送成功', '发送成功', '发送中', '发送失败'] as const)
  return {
    id: `M${between(1000000, 9999999)}`,
    userId: users[(i * 3) % users.length].id,
    type: pick(messageTemplates).name,
    sentAt: dateOffset(Math.floor(i / 4)),
    channel: pick(['短信', '推送', '邮件']),
    status,
    reason: status === '发送失败' ? pick(['号码无效', '用户已关闭推送', '渠道超时']) : '—',
  }
})

export const TICKET_CATEGORIES = ['注册登录问题', '身份认证问题', '贷款申请问题', '审核进度问题', '放款问题', '还款问题', '账单问题', '账户安全问题', '投诉及建议'] as const

export const tickets = Array.from({ length: 22 }, (_, i) => ({
  id: `TK${pad(30210 - i, 6)}`,
  userId: users[(i * 4) % users.length].id,
  category: pick(TICKET_CATEGORIES),
  title: pick(['还款后账单未更新', '无法上传证件照片', '放款一直处理中', '想咨询提前还款', '账户被限制', '验证码收不到', '申请额度为什么这么低', '对罚息有疑问']),
  priority: pick(['高', '中', '中', '低'] as const),
  status: pick(['待处理', '处理中', '处理中', '已解决', '已关闭'] as const),
  assignee: pick(['客服-小周', '客服-阿玲', '客服-Mike', '未分配']),
  createdAt: dateOffset(Math.floor(i / 3)),
}))

export const announcements = [
  { id: 'N001', title: '春节期间放款时效说明', type: '服务通知', status: '已发布', publishedAt: '2026-01-10 09:00', author: '运营-张悦' },
  { id: 'N002', title: '系统维护通知（1月15日 02:00-04:00）', type: '维护通知', status: '待发布', publishedAt: '2026-01-14 20:00', author: '运营-张悦' },
  { id: 'N003', title: '新客专享贷正式上线', type: '产品公告', status: '已发布', publishedAt: '2025-11-02 10:00', author: '运营-李航' },
  { id: 'N004', title: '隐私政策更新说明', type: '政策更新通知', status: '已发布', publishedAt: '2025-12-01 12:00', author: '法务-陈静' },
  { id: 'N005', title: '关于防范冒充客服诈骗的提醒', type: '系统公告', status: '已发布', publishedAt: '2025-12-18 15:30', author: '运营-李航' },
  { id: 'N006', title: '节日特惠贷活动预告', type: '产品公告', status: '草稿', publishedAt: '—', author: '运营-张悦' },
]

export const channelStats = CHANNELS.map((name) => {
  const registered = between(800, 6000)
  const verified = Math.round(registered * (0.5 + rand() * 0.3))
  const applied = Math.round(verified * (0.6 + rand() * 0.25))
  const disbursed = Math.round(applied * (0.45 + rand() * 0.3))
  return { name, registered, verified, applied, disbursed, conversion: +((disbursed / registered) * 100).toFixed(1) }
})

export const admins = [
  { id: 'AD001', name: '赵磊', account: 'admin', role: '超级管理员', status: '正常', lastLogin: '2026-01-12 09:12', ip: '10.0.1.12' },
  { id: 'AD002', name: '张悦', account: 'zhangyue', role: '运营管理员', status: '正常', lastLogin: '2026-01-12 08:45', ip: '10.0.1.33' },
  { id: 'AD003', name: '王敏', account: 'wangmin', role: '认证审核员', status: '正常', lastLogin: '2026-01-12 09:30', ip: '10.0.2.7' },
  { id: 'AD004', name: '李娜', account: 'lina', role: '认证审核员', status: '正常', lastLogin: '2026-01-11 18:20', ip: '10.0.2.8' },
  { id: 'AD005', name: '刘洋', account: 'liuyang', role: '财务人员', status: '正常', lastLogin: '2026-01-12 09:01', ip: '10.0.3.4' },
  { id: 'AD006', name: '陈涛', account: 'chentao', role: '认证审核员', status: '已停用', lastLogin: '2025-12-20 17:44', ip: '10.0.2.9' },
  { id: 'AD007', name: '李航', account: 'lihang', role: '运营管理员', status: '正常', lastLogin: '2026-01-10 14:02', ip: '10.0.1.40' },
]

export const roles = [
  { name: '超级管理员', desc: '系统全部管理权限', members: 1, perms: ['菜单权限', '页面访问权限', '数据查看权限', '数据编辑权限', '审核操作权限', '资金操作权限', '数据导出权限'] },
  { name: '运营管理员', desc: '用户运营、公告、活动', members: 2, perms: ['菜单权限', '页面访问权限', '数据查看权限', '数据编辑权限'] },
  { name: '认证审核员', desc: '身份认证审核', members: 3, perms: ['菜单权限', '页面访问权限', '数据查看权限', '审核操作权限'] },
  { name: '财务人员', desc: '资金流水、对账、财务报表', members: 1, perms: ['菜单权限', '页面访问权限', '数据查看权限', '资金操作权限', '数据导出权限'] },
]

export const PERMISSION_TYPES = ['菜单权限', '页面访问权限', '数据查看权限', '数据编辑权限', '审核操作权限', '资金操作权限', '数据导出权限']

export const operationLogs = Array.from({ length: 24 }, (_, i) => {
  const action = pick([
    ['用户管理', '限制账户功能', '账户状态: 正常', '账户状态: 受限'],
    ['身份认证', '审核通过', '状态: 待审核', '状态: 审核通过'],
    ['身份认证', '审核拒绝', '状态: 审核中', '状态: 审核失败'],
    ['贷款产品', '修改费用配置', '服务费率: 5%', '服务费率: 6%'],
    ['逾期管理', '发起远程锁机', '设备状态: 正常', '设备状态: 已锁定'],
    ['放款管理', '重新提交放款', '放款失败', '放款处理中'],
    ['权限管理', '修改角色权限', '无导出权限', '数据导出权限'],
  ] as const)
  return {
    id: `LOG${between(100000, 999999)}`,
    operator: pick(admins).name,
    time: dateOffset(Math.floor(i / 4)),
    module: action[0],
    content: action[1],
    before: action[2],
    after: action[3],
    ip: `10.0.${between(1, 3)}.${between(2, 60)}`,
    device: pick(['Chrome / macOS', 'Edge / Windows', 'Chrome / Windows']),
    result: rand() > 0.08 ? '成功' : '失败',
  }
})

export const countryConfigs = [
  { name: '菲律宾', code: 'PH', lang: 'English / Filipino', currency: 'PHP', dateFormat: 'MM/DD/YYYY', tz: 'UTC+08:00', products: 3, enabled: true },
  { name: '印度尼西亚', code: 'ID', lang: 'Bahasa Indonesia', currency: 'IDR', dateFormat: 'DD/MM/YYYY', tz: 'UTC+07:00', products: 2, enabled: true },
  { name: '墨西哥', code: 'MX', lang: 'Español', currency: 'MXN', dateFormat: 'DD/MM/YYYY', tz: 'UTC-06:00', products: 2, enabled: true },
  { name: '巴基斯坦', code: 'PK', lang: 'English / Urdu', currency: 'PKR', dateFormat: 'DD/MM/YYYY', tz: 'UTC+05:00', products: 1, enabled: false },
  { name: '尼日利亚', code: 'NG', lang: 'English', currency: 'NGN', dateFormat: 'DD/MM/YYYY', tz: 'UTC+01:00', products: 1, enabled: false },
]

export const riskRules = [
  { id: 'RR01', name: '同一设备多账户注册', desc: '同一设备 ID 关联超过 2 个账户', action: '拒绝申请', hits: 128, enabled: true },
  { id: 'RR02', name: '设备已 Root / 越狱', desc: '检测到设备 Root 或越狱环境', action: '拒绝申请', hits: 41, enabled: true },
  { id: 'RR03', name: '手机型号不在型号库', desc: '设备型号未匹配手机型号库', action: '转人工复核', hits: 76, enabled: true },
  { id: 'RR04', name: '谷歌授权未完成', desc: '放款前未完成谷歌账户授权', action: '阻断放款', hits: 203, enabled: true },
  { id: 'RR05', name: '短时间内频繁申请', desc: '24 小时内提交申请超过 3 次', action: '风险预警', hits: 59, enabled: true },
  { id: 'RR06', name: '证件信息比对不一致', desc: '证件 OCR 与填写信息不一致', action: '转人工复核', hits: 33, enabled: true },
  { id: 'RR07', name: 'IP 地址异地登录', desc: '登录 IP 与注册国家不一致', action: '风险预警', hits: 87, enabled: false },
  { id: 'RR08', name: '历史逾期超过 7 天', desc: '用户历史存在逾期 7 天以上记录', action: '拒绝申请', hits: 64, enabled: true },
]

export const riskWarnings = Array.from({ length: 14 }, (_, i) => ({
  id: `RW${pad(8800 - i, 5)}`,
  userId: users[(i * 6 + 1) % users.length].id,
  rule: pick(riskRules).name,
  level: pick(['高', '中', '低'] as const),
  time: dateOffset(Math.floor(i / 3)),
  status: pick(['待复核', '待复核', '复核中', '已放行', '已拒绝'] as const),
}))

export const dashboardTrend = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(BASE.getTime() - (29 - i) * 86400000)
  const newUsers = between(180, 420) + i * 4
  const applicationsCount = Math.round(newUsers * (0.45 + rand() * 0.2))
  const approved = Math.round(applicationsCount * (0.62 + rand() * 0.15))
  const disbursed = approved * between(1500, 2300)
  return {
    date: `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    newUsers,
    applications: applicationsCount,
    approvalRate: +((approved / applicationsCount) * 100).toFixed(1),
    disbursed,
    repaid: Math.round(disbursed * (0.78 + rand() * 0.2)),
    overdueRate: +(4 + rand() * 3).toFixed(2),
  }
})

export const dashboardStats = {
  users: { total: 128_460, today: 412, week: 2_906, month: 5_311, verifying: 96_210, verified: 88_743, restricted: 1_204 },
  loans: { total: 73_518, today: 238, pending: 57, approved: 61_022, rejected: 9_870, disbursed: 58_391 },
  funds: { totalDisbursed: 104_382_600, todayDisbursed: 412_800, monthDisbursed: 4_986_300, totalRepaid: 98_120_450, todayRepaid: 388_120, outstandingPrincipal: 3_210_700, balance: 3_874_900 },
  risk: { overdueCount: 1_486, overdueAmount: 2_640_380, overdueRate: 5.42, abnormal: 23, warnings: 41 },
}
