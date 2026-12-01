import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { RiskModule } from '@/components/modules/risk'

const RiskPage = defineComponent({
  name: "RiskPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="风险管理" description="配置风控规则，处理风险预警与人工复核。" />
          <RiskModule />
        </>
      )
    }
  },
})

export default RiskPage
