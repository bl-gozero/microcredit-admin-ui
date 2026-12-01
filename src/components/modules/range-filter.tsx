import { defineComponent, shallowRef } from 'vue'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'

const RANGES = ['今日', '昨日', '最近七天', '最近三十天', '本月', '上月', '自定义'] as const

export const RangeFilter = defineComponent({
  name: "RangeFilter",
  inheritAttrs: false,
  setup() {
    const rangeState = shallowRef<(typeof RANGES)[number]>('今日')
    const setRange = (next: typeof rangeState.value | ((previous: typeof rangeState.value) => typeof rangeState.value)) => {
      rangeState.value = typeof next === "function" ? next(rangeState.value) : next
    }

    return () => {
      const range = rangeState.value
      return (
        <div class="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="统计时间范围" class="inline-flex flex-wrap gap-0.5 rounded-lg border bg-card p-1">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={range === r}
                onClick={() => setRange(r)}
                class={cn(
                  'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                  range === r ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {r}
              </button>
            ))}
          </div>
          {range === '自定义' ? (
            <div class="flex items-center gap-1.5">
              <Input type="date" aria-label="开始日期" class="h-8 w-36" defaultValue="2026-01-01" />
              <span class="text-muted-foreground">至</span>
              <Input type="date" aria-label="结束日期" class="h-8 w-36" defaultValue="2026-01-12" />
            </div>
          ) : null}
        </div>
      )
    }
  },
})
