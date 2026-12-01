import { defineComponent, onMounted, onUnmounted } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { ElConfigProvider } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import AdminLayout from './layouts/AdminLayout'
import { checkAdminSession } from './lib/admin-auth'

export default defineComponent({
  name: 'App',
  setup() {
    const route = useRoute()
    const router = useRouter()
    let sessionTimer: number | undefined

    async function revalidateSession() {
      if (route.name === 'admin-login' || document.hidden) return
      const page = route.fullPath
      let unavailable = false
      try {
        if (await checkAdminSession()) return
      } catch {
        unavailable = true
      }
      if (route.name !== 'admin-login' && route.fullPath === page) {
        await router.replace({
          name: 'admin-login',
          query: { next: page, ...(unavailable ? { unavailable: '1' } : {}) },
        })
      }
    }

    onMounted(() => {
      document.addEventListener('visibilitychange', revalidateSession)
      sessionTimer = window.setInterval(revalidateSession, 30_000)
    })
    onUnmounted(() => {
      document.removeEventListener('visibilitychange', revalidateSession)
      window.clearInterval(sessionTimer)
    })

    return () => (
      <ElConfigProvider locale={zhCn}>
        {route.name === 'admin-login' ? <RouterView /> : <AdminLayout><RouterView /></AdminLayout>}
      </ElConfigProvider>
    )
  },
})
