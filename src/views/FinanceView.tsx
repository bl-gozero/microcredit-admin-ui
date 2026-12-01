import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { FinanceModule } from '@/components/modules/finance'

const FinancePage = defineComponent({
  name: "FinancePage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="财务管理" description="资金流水、渠道对账与财务报表。" />
          <FinanceModule />
        </>
      )
    }
  },
})

export default FinancePage
