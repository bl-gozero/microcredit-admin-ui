import { cloneVNode, defineComponent, h, type VNode } from 'vue'
import { ElButton } from 'element-plus'
import { cn } from '@/lib/utils'

const variants: Record<string, string> = {
  default: 'bg-primary text-primary-foreground hover:bg-primary/90',
  outline: 'border bg-background hover:bg-muted',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  ghost: 'hover:bg-muted',
  destructive: 'bg-destructive/10 text-destructive hover:bg-destructive/20',
  link: 'text-primary hover:underline',
}
const sizes: Record<string, string> = {
  default: 'h-8 px-2.5', xs: 'h-6 px-2 text-xs', sm: 'h-7 px-2.5 text-xs',
  lg: 'h-9 px-3', icon: 'size-8', 'icon-xs': 'size-6', 'icon-sm': 'size-7', 'icon-lg': 'size-9',
}

export const Button = defineComponent({
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => {
      const { variant = 'default', size = 'default', nativeButton, render, class: className, ...props } = attrs
      const classes = cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 [&_svg:not([class*=size-])]:size-4',
        variants[String(variant)], sizes[String(size)], className as string,
      )
      const children = slots.default?.()
      if (render) {
        const link = cloneVNode(render as VNode, { ...props, class: classes })
        return h(link.type as never, link.props, { default: () => children })
      }
      return h(ElButton, {
        ...props,
        type: variant === 'default' || variant === 'link' ? 'primary' : variant === 'destructive' ? 'danger' : 'default',
        link: variant === 'link',
        text: variant === 'ghost',
        plain: variant === 'destructive',
        size: size === 'lg' ? 'large' : size === 'xs' || size === 'sm' ? 'small' : 'default',
        class: cn('admin-button [&_svg:not([class*=size-])]:size-4', className as string),
      }, { default: () => children })
    }
  },
})
