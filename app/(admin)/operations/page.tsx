import { PageHeader } from '@/components/admin/shared'
import { OperationsModule } from '@/components/modules/operations'

export default function OperationsPage() {
  return (
    <>
      <PageHeader title="运营管理" description="发布系统与产品公告，查看各推广渠道的注册与转化数据。" />
      <OperationsModule />
    </>
  )
}
