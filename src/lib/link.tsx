import { defineComponent } from 'vue'
import { RouterLink } from 'vue-router'

export default defineComponent({
  props: { href: { type: String, required: true } },
  setup(props, { slots }) {
    return () => <RouterLink to={props.href}>{slots.default?.()}</RouterLink>
  },
})
