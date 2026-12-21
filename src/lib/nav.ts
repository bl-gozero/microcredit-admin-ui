import type { Component } from 'vue'
import {
  LayoutDashboard,
  Users,
  IdCard,
  Package,
  FileInput,
  ShieldAlert,
  Smartphone,
  FileSignature,
  Banknote,
  Wallet,
  AlarmClock,
  ReceiptText,
  Landmark,
  MessageSquare,
  Headset,
  Megaphone,
  KeyRound,
  Settings,
} from 'lucide-vue-next'

export type NavItem = { title: string; href: string; icon: Component; desc: string }
export type NavGroup = { label: string; items: NavItem[] }

export const navGroups: NavGroup[] = [
  {
    label: '概览',
    items: [{ title: '数据总览', href: '/', icon: LayoutDashboard, desc: '经营数据、业务统计、实时数据' }],
  },
  {
    label: '用户',
    items: [
      { title: '用户管理', href: '/users', icon: Users, desc: '用户列表、用户详情、账户状态' },
      { title: '身份认证', href: '/verification', icon: IdCard, desc: '认证审核、认证记录、异常处理' },
      { title: '黑名单管理', href: '/overdue-blacklist', icon: ShieldAlert, desc: '逾期申请及结清状态' },
    ],
  },
  {
    label: '贷款业务',
    items: [
      { title: '贷款产品', href: '/products', icon: Package, desc: '产品列表、产品配置、费用配置' },
      { title: '贷款申请', href: '/applications', icon: FileInput, desc: '申请列表、申请详情、申请状态' },
      { title: '风险管理', href: '/risk', icon: ShieldAlert, desc: '风险规则、风险预警、人工复核' },
      { title: '手机额度', href: '/review', icon: Smartphone, desc: '手机型号库、自动额度评估' },
      { title: '合同管理', href: '/contracts', icon: FileSignature, desc: '合同列表、合同模板、签署记录' },
      { title: '放款管理', href: '/disbursements', icon: Banknote, desc: '放款申请、放款记录、失败处理' },
    ],
  },
  {
    label: '还款与账务',
    items: [
      { title: '还款管理', href: '/repayments', icon: Wallet, desc: '还款记录、提前还款、异常处理' },
      { title: '逾期管理', href: '/overdue', icon: AlarmClock, desc: '逾期列表、逾期等级、逾期处理' },
      { title: '账单管理', href: '/bills', icon: ReceiptText, desc: '账单列表、还款计划、账单详情' },
      { title: '财务管理', href: '/finance', icon: Landmark, desc: '资金流水、对账管理、财务报表' },
    ],
  },
  {
    label: '数据统计',
    items: [
      { title: '金额统计', href: '/amount-statistics', icon: Landmark, desc: '最近七天的到期、回收及复贷统计' },
      { title: '安装统计', href: '/installation-statistics', icon: ReceiptText, desc: '安装、注册及新客放款统计' },
      { title: '还款统计', href: '/repayment-statistics', icon: ReceiptText, desc: '还款、展期与逾期档统计' },
      { title: '认证统计', href: '/certification-statistics', icon: ReceiptText, desc: '注册用户认证完成情况' },
      { title: '渠道逾期', href: '/channel-overdue-statistics', icon: ReceiptText, desc: '新客申请、首贷与逾期统计' },
      { title: '收支统计', href: '/cash-flow', icon: ReceiptText, desc: '实际入账、出账与资金余额' },
      { title: '申请统计', href: '/application-statistics', icon: ReceiptText, desc: '新客申请与放款结果' },
      { title: '型号逾期', href: '/model-overdue-statistics', icon: ReceiptText, desc: '按手机型号汇总放款和逾期' },
    ],
  },
  {
    label: '运营服务',
    items: [
      { title: '消息管理', href: '/messages', icon: MessageSquare, desc: '消息模板、消息发送、发送记录' },
      { title: '客服管理', href: '/support', icon: Headset, desc: '工单列表、工单分类' },
      { title: '运营管理', href: '/operations', icon: Megaphone, desc: '推广统计' },
      { title: '内容管理', href: '/articles', icon: Megaphone, desc: '常见问题、企业动态、企业资质' },
    ],
  },
  {
    label: '系统',
    items: [
      { title: '权限管理', href: '/permissions', icon: KeyRound, desc: '管理员、角色、权限、操作日志' },
      { title: '系统设置', href: '/settings', icon: Settings, desc: '基础配置、地区配置、支付配置' },
      { title: 'App 版本管理', href: '/app-releases', icon: Settings, desc: 'Android 安装包和热更新发布' },
    ],
  },
]

export const navItems = navGroups.flatMap((g) => g.items)
