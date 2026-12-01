import { ElInput } from 'element-plus'
import { defineComponent, h, ref } from 'vue'

export const Input = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs }) {
    const draft = ref(String(attrs.defaultValue ?? ''))

    function update(value: string) {
      draft.value = value
      const listener = attrs.onValueChange as ((value: string) => void) | undefined
      listener?.(value)
    }

    return () => {
      const { value, defaultValue, onValueChange, type, ...props } = attrs
      const modelValue = String(value ?? draft.value)
      if (type === 'date') {
        return h('input', {
          ...props,
          type: 'date',
          value: modelValue,
          class: ['rounded-lg border bg-card px-2 text-sm', props.class],
          onInput: (event: Event) => update((event.target as HTMLInputElement).value),
        })
      }
      return h(ElInput, {
        ...props,
        type: String(type ?? 'text'),
        modelValue,
        'onUpdate:modelValue': update,
      })
    }
  },
})
