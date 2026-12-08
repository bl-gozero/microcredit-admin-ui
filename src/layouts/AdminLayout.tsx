import { adminTimeZoneLabel } from '@/lib/admin-time'
import { defineComponent, onUnmounted, ref } from 'vue'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppSidebar } from '@/components/admin/app-sidebar'
import { SiteHeader } from '@/components/admin/site-header'

const AdminLayout = defineComponent({
  name: "AdminLayout",
  setup(_, { slots }) {
    const scrolling = ref(false)
    let hideScrollbar: number | undefined

    function showScrollbar() {
      scrolling.value = true
      window.clearTimeout(hideScrollbar)
      hideScrollbar = window.setTimeout(() => { scrolling.value = false }, 700)
    }

    onUnmounted(() => window.clearTimeout(hideScrollbar))

    return () => (
      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset class="bg-background">
            <SiteHeader />
            <div class="border-b px-4 py-2 text-right text-xs text-muted-foreground">时间显示：{adminTimeZoneLabel.value}</div>
            <div
              class={['page-scroll min-h-0 flex-1 overflow-y-auto', { 'page-scrolling': scrolling.value }]}
              onScroll={showScrollbar}
              tabindex={0}
              role="region"
              aria-label="页面内容"
            >
              <div class="mx-auto flex w-full max-w-[1680px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                {slots.default?.()}
              </div>
            </div>
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    )
  },
})

export default AdminLayout
