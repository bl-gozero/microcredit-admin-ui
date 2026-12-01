import { defineComponent } from 'vue'
import { Input } from './input'

export const Textarea = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs }) {
    return () => <Input rows={3} {...attrs} type="textarea" />
  },
})
