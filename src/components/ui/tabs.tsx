import { TabsRoot, TabsList as List, TabsTrigger as Trigger, TabsContent as Content } from 'reka-ui'
import { defineComponent, h, mergeProps, type Component } from 'vue'

function styled(component: Component, baseClass: string) {
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => h(component, mergeProps({ class: baseClass }, attrs), slots)
    },
  })
}

export const Tabs = styled(TabsRoot, 'flex flex-col gap-3')
export const TabsList = styled(List, 'inline-flex w-fit flex-wrap gap-1 rounded-lg bg-muted p-1')
export const TabsTrigger = styled(Trigger, 'rounded-md px-2.5 py-1 text-sm text-muted-foreground outline-none focus-visible:ring-2 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm')
export const TabsContent = styled(Content, 'min-w-0 outline-none')
