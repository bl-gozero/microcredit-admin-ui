import { PageHeader } from '@/components/admin/shared'
import { OverdueModule } from '@/components/modules/overdue'

export default function OverduePage() {
  return (
    <>
      <PageHeader title="逾期管理" description="查看逾期借款、逾期等级，发送提醒或发起远程锁机处理。" />
      <OverdueModule />
    </>
  )
}
