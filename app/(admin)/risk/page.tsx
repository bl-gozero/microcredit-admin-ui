import { PageHeader } from '@/components/admin/shared'
import { RiskModule } from '@/components/modules/risk'

export default function RiskPage() {
  return (
    <>
      <PageHeader title="风险管理" description="配置风控规则，处理风险预警与人工复核。" />
      <RiskModule />
    </>
  )
}
