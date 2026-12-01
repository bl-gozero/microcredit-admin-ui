import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { OperationsModule } from '@/components/modules/operations'

const OperationsPage = defineComponent({
  name: "OperationsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="运营管理" description="发布系统与产品公告，查看各推广渠道的注册与转化数据。" />
          <OperationsModule />
        </>
      )
    }
  },
})

export default OperationsPage
