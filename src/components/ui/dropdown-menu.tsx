import { DropdownMenuRoot, DropdownMenuTrigger as Trigger, DropdownMenuPortal, DropdownMenuContent as Content, DropdownMenuItem as Item, DropdownMenuGroup, DropdownMenuLabel as Label, DropdownMenuSeparator as Separator } from 'reka-ui'
import { defineComponent } from 'vue'
import { trigger } from './dialog'

export { DropdownMenuGroup }
export const DropdownMenu = DropdownMenuRoot
export const DropdownMenuTrigger = trigger(Trigger)
export const DropdownMenuContent = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => (
      <DropdownMenuPortal>
        <Content class={['z-50 min-w-40 rounded-lg border bg-popover p-1 shadow-md', attrs.class]} align={attrs.align as 'end'} sideOffset={5}>
          {slots.default?.()}
        </Content>
      </DropdownMenuPortal>
    )
  },
})
export const DropdownMenuItem = defineComponent({
  setup(_, { attrs, slots }) {
    return () => <Item class={['flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted [&_svg]:size-4', attrs.variant === 'destructive' && 'text-destructive']}>{slots.default?.()}</Item>
  },
})
export const DropdownMenuLabel = defineComponent({
  setup(_, { slots }) {
    return () => <Label class="px-2 py-1.5 text-xs text-muted-foreground">{slots.default?.()}</Label>
  },
})
export const DropdownMenuSeparator = defineComponent({
  setup() {
    return () => <Separator class="my-1 border-t" />
  },
})
