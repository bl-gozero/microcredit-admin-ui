import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { ApplicationsModule } from '@/components/modules/applications'

const ApplicationsPage = defineComponent({
  name: "ApplicationsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="贷款申请" description="查看全部贷款申请及流程进度：已提交 → 审核中 → 审核通过 → 待签署合同 → 谷歌授权 → 放款处理中 → 放款成功。" />
          <ApplicationsModule />
        </>
      )
    }
  },
})

export default ApplicationsPage
