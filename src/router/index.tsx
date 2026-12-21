import { createRouter, createWebHistory } from 'vue-router'
import { canViewPage, checkAdminSession } from '@/lib/admin-auth'
import { navItems } from '@/lib/nav'
import { loadPageData } from '@/lib/page-data'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', name: 'admin-login', component: () => import('@/views/AdminLoginView') },
    { path: '/forbidden', name: 'forbidden', component: () => <main class="p-6" role="alert">当前角色无权访问此页面。</main> },
    { path: '/', component: () => import('@/views/DashboardView') },
    { path: '/applications', component: () => import('@/views/ApplicationsView') },
    { path: '/bills', component: () => import('@/views/BillsView') },
    { path: '/contracts', component: () => import('@/views/ContractsView') },
    { path: '/disbursements', component: () => import('@/views/DisbursementsView') },
    { path: '/finance', component: () => import('@/views/FinanceView') },
    { path: '/amount-statistics', component: () => import('@/views/AmountStatisticsView') },
    { path: '/installation-statistics', component: () => import('@/views/InstallationStatisticsView') },
    { path: '/repayment-statistics', component: () => import('@/views/RepaymentStatisticsView') },
    { path: '/certification-statistics', component: () => import('@/views/CertificationStatisticsView') },
    { path: '/channel-overdue-statistics', component: () => import('@/views/ChannelOverdueStatisticsView') },
    { path: '/cash-flow', component: () => import('@/views/CashFlowView') },
    { path: '/application-statistics', component: () => import('@/views/ApplicationStatisticsView') },
    { path: '/model-overdue-statistics', component: () => import('@/views/ModelOverdueStatisticsView') },
    { path: '/messages', component: () => import('@/views/MessagesView') },
    { path: '/operations', component: () => import('@/views/OperationsView') },
    { path: '/articles', component: () => import('@/views/ArticlesView') },
    { path: '/overdue', component: () => import('@/views/OverdueView') },
    { path: '/permissions', component: () => import('@/views/PermissionsView') },
    { path: '/products', component: () => import('@/views/ProductsView') },
    { path: '/repayments', component: () => import('@/views/RepaymentsView') },
    { path: '/review', component: () => import('@/views/ReviewView') },
    { path: '/risk', component: () => import('@/views/RiskView') },
    { path: '/settings', component: () => import('@/views/SettingsView') },
    { path: '/app-releases', component: () => import('@/views/AppReleasesView') },
    { path: '/support', component: () => import('@/views/SupportView') },
    { path: '/users', component: () => import('@/views/UsersView') },
    { path: '/users/:id', component: () => import('@/views/UserDetailView') },
    { path: '/verification', component: () => import('@/views/VerificationView') },
    { path: '/overdue-blacklist', component: () => import('@/views/OverdueBlacklistView') },
    { path: '/:pathMatch(.*)*', component: () => <p role="alert">页面不存在</p> },
  ],
})

router.beforeEach(async (to) => {
  if (to.name === 'admin-login') return true
  try {
    if (await checkAdminSession()) {
      if (to.name==='forbidden') return true
      if (!canViewPage(to.path)) {
        if (to.path === '/') return navItems.find(item=>canViewPage(item.href))?.href ?? {name:'forbidden'}
        return { name:'forbidden' }
      }
      if (to.path !== '/permissions') await loadPageData(to.path)
      return true
    }
  } catch {
    return { name: 'admin-login', query: { next: to.fullPath, unavailable: '1' } }
  }
  return { name: 'admin-login', query: { next: to.fullPath } }
})

export default router
