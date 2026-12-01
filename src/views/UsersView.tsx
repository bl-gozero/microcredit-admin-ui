import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { UsersTable } from '@/components/modules/users-table'

const UsersPage = defineComponent({
  name: "UsersPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="用户管理" description="查看平台注册用户，按认证、贷款、账户状态筛选，并进入用户详情处理账户状态。" />
          <UsersTable />
        </>
      )
    }
  },
})

export default UsersPage
