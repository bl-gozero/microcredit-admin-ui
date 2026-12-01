import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { ReviewModule } from '@/components/modules/review'

const ReviewPage = defineComponent({
  name: "ReviewPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="贷款审核" description="维护手机型号库及对应可借额度，系统按型号库自动完成额度评估与审核。" />
          <ReviewModule />
        </>
      )
    }
  },
})

export default ReviewPage
