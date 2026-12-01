import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { RepaymentsModule } from '@/components/modules/repayments'

const RepaymentsPage = defineComponent({
  name: "RepaymentsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="还款管理" description="状态：待还款 / 处理中 / 已还款 / 还款失败 / 已逾期 / 已退款。支持提前还款查询与异常人工处理。" />
          <RepaymentsModule />
        </>
      )
    }
  },
})

export default RepaymentsPage
