import { useRoute } from 'vue-router'
import { defineComponent, h } from 'vue'
import Link from '@/lib/link'
import { Landmark } from 'lucide-vue-next'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { navGroups } from '@/lib/nav'
import { canViewPage } from '@/lib/admin-auth'

export const AppSidebar = defineComponent({
  name: "AppSidebar",
  inheritAttrs: false,
  setup() {
    const route = useRoute()

    return () => {
      const pathname = route.path
      const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

      return (
        <Sidebar>
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" render={<Link href="/" />} tooltip="LoanAdmin">
                  <span class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-sidebar-primary text-sidebar-primary-foreground">
                    <Landmark class="size-4" aria-hidden="true" />
                  </span>
                  <span class="flex flex-col leading-tight">
                    <span class="font-semibold text-sidebar-accent-foreground">LoanAdmin</span>
                    <span class="text-xs text-sidebar-foreground/70">贷款业务管理后台</span>
                  </span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
          <SidebarContent>
            {navGroups.map(group=>({...group,items:group.items.filter(item=>canViewPage(item.href))})).filter(group=>group.items.length).map((group) => (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel class="text-sidebar-foreground/50">{group.label}</SidebarGroupLabel>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isActive(item.href)}
                        tooltip={item.title}
                        render={<Link href={item.href} />}
                        class="data-active:bg-sidebar-primary data-active:font-semibold data-active:text-sidebar-primary-foreground"
                      >
                        {h(item.icon, { 'aria-hidden': 'true' })}
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            ))}
          </SidebarContent>
        </Sidebar>
      )
    }
  },
})
