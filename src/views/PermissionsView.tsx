import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { PermissionsModule } from '@/components/modules/permissions'

const PermissionsPage = defineComponent({
  name: "PermissionsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="权限管理" description="管理后台管理员账号、角色权限，并审计所有后台操作日志。" />
          <PermissionsModule />
        </>
      )
    }
  },
})

export default PermissionsPage
