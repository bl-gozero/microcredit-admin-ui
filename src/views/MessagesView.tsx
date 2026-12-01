import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { MessagesModule } from '@/components/modules/messages'

const MessagesPage = defineComponent({
  name: "MessagesPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="消息管理" description="管理系统通知模板、手动发送消息并追踪发送记录。" />
          <MessagesModule />
        </>
      )
    }
  },
})

export default MessagesPage
