import { defineComponent, h } from 'vue'
import { cn } from '@/lib/utils'

export function element(tag: string, baseClass = '') {
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => h(tag, { ...attrs, class: cn(baseClass, attrs.class as string) }, slots.default?.())
    },
  })
}
