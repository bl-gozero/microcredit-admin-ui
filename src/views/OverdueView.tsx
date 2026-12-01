import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { OverdueModule } from '@/components/modules/overdue'

const OverduePage = defineComponent({
  name: "OverduePage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="逾期管理" description="查看逾期借款、逾期等级，发送提醒或发起远程锁机处理。" />
          <OverdueModule />
        </>
      )
    }
  },
})

export default OverduePage
