import { defineComponent, h } from 'vue'

export function checkControl(role: 'checkbox' | 'switch') {
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs }) {
      return () => {
        const { onCheckedChange, ...props } = attrs
        return h('input', {
          ...props,
          class: ['size-4 accent-primary', props.class],
          role,
          type: 'checkbox',
          onChange: (event: Event) => (onCheckedChange as (checked: boolean) => void)?.((event.target as HTMLInputElement).checked),
        })
      }
    },
  })
}

export const Checkbox = checkControl('checkbox')
