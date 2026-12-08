import { defineComponent, onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { loadPageData } from '@/lib/page-data'
import { PageHeader } from '@/components/admin/shared'
import { PermissionsModule } from '@/components/modules/permissions'

const PermissionsPage = defineComponent({
  name: "PermissionsPage",
  inheritAttrs: false,
  setup() {
    const loading = ref(true)
    const error = ref('')
    async function load() {
      loading.value = true
      error.value = ''
      try {
        await loadPageData('/permissions')
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '无法加载权限管理'
      } finally {
        loading.value = false
      }
    }
    onMounted(load)
    return () => {
      return (
        <>
          <PageHeader title="权限管理" description="管理后台管理员账号、角色权限，并审计所有后台操作日志。" />
          {loading.value ? <p role="status">正在加载权限管理…</p>
            : error.value ? <div role="alert" class="space-y-2"><p>{error.value}</p><Button onClick={load}>重试</Button></div>
            : <PermissionsModule />}
        </>
      )
    }
  },
})

export default PermissionsPage
