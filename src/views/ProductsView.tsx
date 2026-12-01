import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { ProductsModule } from '@/components/modules/products'

const ProductsPage = defineComponent({
  name: "ProductsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="贷款产品" description="管理产品上下线流程（草稿 → 待审核 → 已上线 → 已下线），并配置利息、服务费、审计费、罚息与违约金规则。" />
          <ProductsModule />
        </>
      )
    }
  },
})

export default ProductsPage
