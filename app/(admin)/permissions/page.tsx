import { PageHeader } from '@/components/admin/shared'
import { PermissionsModule } from '@/components/modules/permissions'

export default function PermissionsPage() {
  return (
    <>
      <PageHeader title="权限管理" description="管理后台管理员账号、角色权限，并审计所有后台操作日志。" />
      <PermissionsModule />
    </>
  )
}
