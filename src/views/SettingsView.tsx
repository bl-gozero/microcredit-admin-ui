import { defineComponent } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { SettingsModule } from '@/components/modules/settings'

const SettingsPage = defineComponent({
  name: "SettingsPage",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <>
          <PageHeader title="系统设置" description="平台基础参数、开放国家/地区及支付渠道配置。" />
          <SettingsModule />
        </>
      )
    }
  },
})

export default SettingsPage
