import { cloneVNode, defineComponent, h, inject, provide, ref, type InjectionKey, type Ref, type VNode } from 'vue'
import { PanelLeft } from 'lucide-vue-next'
import { element } from './element'

const expandedKey: InjectionKey<Ref<boolean>> = Symbol('sidebar')

export const SidebarProvider = defineComponent({
  setup(_, { slots }) {
    const expanded = ref(window.matchMedia('(min-width: 768px)').matches)
    provide(expandedKey, expanded)
    return () => <div class="flex h-dvh w-full overflow-hidden">{slots.default?.()}</div>
  },
})

export const Sidebar = defineComponent({
  inheritAttrs: false,
  setup(_, { slots }) {
    const expanded = inject(expandedKey)!
    return () => (
      <>
        <button v-show={expanded.value} type="button" aria-label="关闭导航" class="fixed inset-0 z-30 bg-slate-900/20 md:hidden" onClick={() => { expanded.value = false }} />
        <aside v-show={expanded.value} class="sticky top-0 z-40 flex h-dvh w-56 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground max-md:fixed max-md:inset-y-0 max-md:left-0">
          {slots.default?.()}
        </aside>
      </>
    )
  },
})

export const SidebarTrigger = defineComponent({
  setup() {
    const expanded = inject(expandedKey)!
    return () => <button type="button" class="grid size-8 place-items-center rounded hover:bg-muted" aria-label="切换侧边栏" aria-expanded={expanded.value} onClick={() => { expanded.value = !expanded.value }}><PanelLeft class="size-4" /></button>
  },
})

export const SidebarMenuButton = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const expanded = inject(expandedKey)!
    return () => {
      const { render, isActive, tooltip, size, class: className } = attrs
      const target = render as VNode
      const link = cloneVNode(target, {
        title: tooltip,
        'data-active': isActive ? '' : undefined,
        'aria-current': isActive ? 'page' : undefined,
        class: ['flex min-h-9 items-center gap-2.5 rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-sidebar-accent [&_svg]:size-4 [&_svg]:shrink-0', size === 'lg' && 'py-2', className],
        onClick: () => { if (window.matchMedia('(max-width: 767px)').matches) expanded.value = false },
      })
      return h(link.type as never, link.props, { default: () => slots.default?.() })
    }
  },
})

export const SidebarInset = element('main', 'flex min-w-0 flex-1 flex-col')
export const SidebarHeader = element('div', 'flex h-16 shrink-0 items-center border-b border-sidebar-border px-3 [&>ul]:w-full')
export const SidebarContent = element('div', 'sidebar-scroll flex-1 overflow-y-auto px-3 py-3')
export const SidebarGroup = element('section', 'py-2.5')
export const SidebarGroupLabel = element('div', 'px-3 pb-1.5 text-xs font-medium')
export const SidebarMenu = element('ul', 'space-y-0.5')
export const SidebarMenuItem = element('li')
