'use client'

import { usePathname } from 'next/navigation'
import { Bell, LogOut, Search, UserCog } from 'lucide-react'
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

export function SiteHeader() {
  const pathname = usePathname()
  const current =
    navItems.find((i) => (i.href === '/' ? pathname === '/' : pathname.startsWith(i.href))) ?? navItems[0]

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-card/95 px-4 backdrop-blur">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 h-4" />
      <nav aria-label="面包屑" className="flex items-center gap-1.5 text-sm">
        <span className="text-muted-foreground">管理后台</span>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">{current.title}</span>
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="global-search" className="sr-only">
            全局搜索
          </label>
          <input
            id="global-search"
            placeholder="搜索用户编号 / 申请编号 / 手机号"
            className="h-8 w-72 rounded-md border bg-background pr-3 pl-8 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>
        <Button variant="ghost" size="icon" className="relative" aria-label="通知，3 条未读">
          <Bell />
          <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive" aria-hidden="true" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" className="h-9 gap-2 px-1.5" />}>
            <Avatar className="size-7">
              <AvatarFallback className="bg-primary text-xs text-primary-foreground">赵</AvatarFallback>
            </Avatar>
            <span className="hidden text-sm sm:inline">赵磊 · 超级管理员</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel>admin@loanadmin.com</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <UserCog /> 个人设置
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive">
              <LogOut /> 退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
