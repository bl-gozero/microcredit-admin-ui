import { PageHeader } from '@/components/admin/shared'
import { FinanceModule } from '@/components/modules/finance'

export default function FinancePage() {
  return (
    <>
      <PageHeader title="财务管理" description="资金流水、渠道对账与财务报表。" />
      <FinanceModule />
    </>
  )
}
