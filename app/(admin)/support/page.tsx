import { PageHeader } from '@/components/admin/shared'
import { SupportModule } from '@/components/modules/support'

export default function SupportPage() {
  return (
    <>
      <PageHeader title="客服管理" description="处理用户工单，按问题分类追踪服务进度。" />
      <SupportModule />
    </>
  )
}
