import { createRouter, createWebHistory } from 'vue-router'
import { checkAdminSession } from '@/lib/admin-auth'
import { loadPageData } from '@/lib/page-data'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', name: 'admin-login', component: () => import('@/views/AdminLoginView') },
    { path: '/', component: () => import('@/views/DashboardView') },
    { path: '/applications', component: () => import('@/views/ApplicationsView') },
    { path: '/bills', component: () => import('@/views/BillsView') },
    { path: '/contracts', component: () => import('@/views/ContractsView') },
    { path: '/disbursements', component: () => import('@/views/DisbursementsView') },
    { path: '/finance', component: () => import('@/views/FinanceView') },
    { path: '/messages', component: () => import('@/views/MessagesView') },
    { path: '/operations', component: () => import('@/views/OperationsView') },
    { path: '/overdue', component: () => import('@/views/OverdueView') },
    { path: '/permissions', component: () => import('@/views/PermissionsView') },
    { path: '/products', component: () => import('@/views/ProductsView') },
    { path: '/repayments', component: () => import('@/views/RepaymentsView') },
    { path: '/review', component: () => import('@/views/ReviewView') },
    { path: '/risk', component: () => import('@/views/RiskView') },
    { path: '/settings', component: () => import('@/views/SettingsView') },
    { path: '/support', component: () => import('@/views/SupportView') },
    { path: '/users', component: () => import('@/views/UsersView') },
    { path: '/users/:id', component: () => import('@/views/UserDetailView') },
    { path: '/verification', component: () => import('@/views/VerificationView') },
    { path: '/:pathMatch(.*)*', component: () => <p role="alert">页面不存在</p> },
  ],
})

router.beforeEach(async (to) => {
  if (to.name === 'admin-login') return true
  try {
    if (await checkAdminSession()) {
      await loadPageData(to.path)
      return true
    }
  } catch {
    return { name: 'admin-login', query: { next: to.fullPath, unavailable: '1' } }
  }
  return { name: 'admin-login', query: { next: to.fullPath } }
})

export default router
