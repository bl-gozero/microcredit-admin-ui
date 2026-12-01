import { useRoute, useRouter } from 'vue-router'
import { defineComponent, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Bell, ChevronRight, LogOut, Search, UserCog } from 'lucide-vue-next'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { navItems } from '@/lib/nav'
import { adminAccount, logoutAdmin } from '@/lib/admin-auth'

export const SiteHeader = defineComponent({
  name: "SiteHeader",
  inheritAttrs: false,
  setup() {
    const route = useRoute()
    const router = useRouter()
    const loggingOut = ref(false)

    async function signOut() {
      if (loggingOut.value) return
      loggingOut.value = true
      try {
        await logoutAdmin()
        await router.replace({ name: 'admin-login' })
      } catch {
        ElMessage.error('退出登录失败，请重试')
      } finally {
        loggingOut.value = false
      }
    }

    return () => {
      const pathname = route.path
      const username = adminAccount.value?.username ?? '管理员'
      const current =
        navItems.find((i) => (i.href === '/' ? pathname === '/' : pathname.startsWith(i.href))) ?? navItems[0]

      return (
        <header class="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <SidebarTrigger class="-ml-1" />
          <Separator orientation="vertical" class="mx-1 h-4" />
          <nav aria-label="面包屑" class="flex items-center gap-1.5 text-sm">
            <span class="text-muted-foreground">管理后台</span>
            <ChevronRight class="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span class="font-medium">{current.title}</span>
          </nav>
          <div class="ml-auto flex items-center gap-2">
            <div class="relative hidden md:block">
              <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <label for="global-search" class="sr-only">
                全局搜索
              </label>
              <input
                id="global-search"
                placeholder="搜索用户编号 / 申请编号 / 手机号"
                class="h-9 w-64 rounded-lg border bg-background pr-3 pl-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </div>
            <Button variant="ghost" size="icon" class="relative" aria-label="通知，3 条未读">
              <Bell />
              <span class="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive" aria-hidden="true" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" class="h-9 gap-2 px-1.5" />}>
                <Avatar class="size-7">
                  <AvatarFallback class="bg-primary text-xs text-primary-foreground">{username.slice(0, 1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span class="hidden text-sm sm:inline">{username} · 管理员</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" class="w-48">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{username}</DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <UserCog /> 个人设置
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" disabled={loggingOut.value} onSelect={() => { void signOut() }}>
                  <LogOut /> 退出登录
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
      )
    }
  },
})
