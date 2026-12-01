import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { DisbursementsModule } from '@/components/modules/disbursements'

const DisbursementsPage = defineComponent({
  name: "DisbursementsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="放款管理" description="状态流转：待放款 → 放款处理中 → 放款成功 / 放款失败 / 已取消。" />
          <DisbursementsModule />
        </>
      )
    }
  },
})

export default DisbursementsPage
