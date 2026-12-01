import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { VerificationModule } from '@/components/modules/verification'

const VerificationPage = defineComponent({
  name: "VerificationPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="身份认证" description="审核用户提交的身份资料，支持通过、拒绝（需填写原因）、要求重新提交、转人工复核。" />
          <VerificationModule />
        </>
      )
    }
  },
})

export default VerificationPage
