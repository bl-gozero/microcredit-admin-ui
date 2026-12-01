import { PageHeader } from '@/components/admin/shared'
import { MessagesModule } from '@/components/modules/messages'

export default function MessagesPage() {
  return (
    <>
      <PageHeader title="消息管理" description="管理系统通知模板、手动发送消息并追踪发送记录。" />
      <MessagesModule />
    </>
  )
}
