import { PageHeader } from '@/components/admin/shared'
import { ContractsModule } from '@/components/modules/contracts'

export default function ContractsPage() {
  return (
    <>
      <PageHeader title="合同管理" description="管理借款合同、合同模板版本及用户电子签署记录。" />
      <ContractsModule />
    </>
  )
}
