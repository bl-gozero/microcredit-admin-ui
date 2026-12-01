import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { BillsModule } from '@/components/modules/bills'

const BillsPage = defineComponent({
  name: "BillsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="账单管理" description="查看用户账单、还款计划与费用构成。" />
          <BillsModule />
        </>
      )
    }
  },
})

export default BillsPage
