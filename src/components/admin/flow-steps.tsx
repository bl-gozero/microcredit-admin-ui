import { defineComponent } from 'vue'
import { Check } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

export const FlowSteps = defineComponent({
  name: "FlowSteps",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({ steps, current, failed }: { steps: readonly string[]; current: number; failed?: boolean }) {
      return (
        <ol class="flex flex-wrap items-center gap-y-2 text-xs" aria-label="业务流程">
          {steps.map((s, i) => {
            const done = i < current
            const active = i === current
            return (
              <li key={s} class="flex items-center" aria-current={active ? 'step' : undefined}>
                <span
                  class={cn(
                    'flex items-center gap-1.5 rounded-full border px-2.5 py-1',
                    done && 'border-primary/30 bg-primary/10 text-primary',
                    active && !failed && 'border-primary bg-primary text-primary-foreground',
                    active && failed && 'border-destructive bg-destructive text-white',
                    !done && !active && 'text-muted-foreground',
                  )}
                >
                  {done ? <Check class="size-3" aria-hidden="true" /> : <span class="tabular-nums">{i + 1}</span>}
                  {s}
                </span>
                {i < steps.length - 1 ? <span class={cn('mx-1 h-px w-4', done ? 'bg-primary' : 'bg-border')} aria-hidden="true" /> : null}
              </li>
            )
          })}
        </ol>
      )
    }
    return () => render(attrs as never)
  },
})
