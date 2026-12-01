import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { SupportModule } from '@/components/modules/support'

const SupportPage = defineComponent({
  name: "SupportPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="客服管理" description="处理用户工单，按问题分类追踪服务进度。" />
          <SupportModule />
        </>
      )
    }
  },
})

export default SupportPage
