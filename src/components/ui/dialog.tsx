import { DialogRoot, DialogTrigger as Trigger, DialogClose as Close, DialogPortal, DialogOverlay, DialogContent as Content, DialogTitle as Title, DialogDescription as Description } from 'reka-ui'
import { defineComponent, h, mergeProps, type Component, type VNode } from 'vue'
import { X } from 'lucide-vue-next'
import { element } from './element'

export const Dialog = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { open, onOpenChange, ...props } = attrs
      return h(DialogRoot, {
        ...props,
        open: open as boolean | undefined,
        'onUpdate:open': onOpenChange as ((value: boolean) => void) | undefined,
      }, slots)
    }
  },
})

export function trigger(component: Component) {
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => {
        const { render, ...props } = attrs
        const target = render as VNode | undefined
        return h(component, { ...props, asChild: !!target }, {
          default: () => target && slots.default
            ? h(target.type as Component, target.props ?? {}, { default: slots.default })
            : target ?? slots.default?.(),
        })
      }
    },
  })
}

export function panel(side: 'center' | 'right') {
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => (
        <DialogPortal>
          <DialogOverlay class="fixed inset-0 z-40 bg-black/40" />
          <Content {...mergeProps({
            class: side === 'center'
              ? 'fixed top-1/2 left-1/2 z-50 grid max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-1/2 gap-4 overflow-auto rounded-xl border bg-background p-5 shadow-xl'
              : 'fixed inset-y-0 right-0 z-50 grid w-full max-w-xl content-start gap-4 overflow-auto border-l bg-background p-5 shadow-xl',
          }, attrs)}>
            {slots.default?.()}
            <Close aria-label="关闭" class="absolute top-3 right-3 rounded p-1 text-muted-foreground hover:bg-muted focus-visible:ring-2">
              <X class="size-4" />
            </Close>
          </Content>
        </DialogPortal>
      )
    },
  })
}

export const DialogTrigger = trigger(Trigger)
export const DialogClose = trigger(Close)
export const DialogContent = panel('center')
export const DialogTitle = Title
export const DialogDescription = defineComponent({
  setup(_, { slots }) {
    return () => <Description class="text-sm text-muted-foreground">{slots.default?.()}</Description>
  },
})
export const DialogHeader = element('div', 'grid gap-1.5 pr-6')
export const DialogFooter = element('div', 'flex flex-wrap justify-end gap-2')
