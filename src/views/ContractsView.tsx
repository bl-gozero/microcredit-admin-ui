import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { ContractsModule } from '@/components/modules/contracts'

const ContractsPage = defineComponent({
  name: "ContractsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="合同管理" description="管理借款合同、合同模板版本及用户电子签署记录。" />
          <ContractsModule />
        </>
      )
    }
  },
})

export default ContractsPage
