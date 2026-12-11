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
          <PageHeader title="客服管理" description="接待在线会话并处理用户工单。" />
          <SupportModule />
        </>
      )
    }
  },
})

export default SupportPage
