import { reportTimeZone } from '@/lib/admin-time'
import { defineComponent, shallowRef } from 'vue'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { reloadOverview } from '@/lib/page-data'

const RANGES = ['今日', '昨日', '最近七天', '最近三十天', '本月', '上月', '自定义'] as const
const calendar = new Intl.DateTimeFormat('sv-SE',{timeZone:reportTimeZone,year:'numeric',month:'2-digit',day:'2-digit'})

export const RangeFilter = defineComponent({
  name: "RangeFilter",
  inheritAttrs: false,
  setup() {
    const rangeState = shallowRef<(typeof RANGES)[number]>('最近七天')
    const from = shallowRef('')
    const to = shallowRef('')
    const setRange = (next: typeof rangeState.value | ((previous: typeof rangeState.value) => typeof rangeState.value)) => {
      rangeState.value = typeof next === "function" ? next(rangeState.value) : next
      if (rangeState.value === '自定义') return
      const start = new Date(calendar.format(new Date())+'T00:00:00Z')
      const end = new Date(start)
      switch(rangeState.value) {
        case '昨日': start.setUTCDate(start.getUTCDate()-1);end.setTime(start.getTime());break
        case '最近七天': start.setUTCDate(start.getUTCDate()-6);break
        case '最近三十天': start.setUTCDate(start.getUTCDate()-29);break
        case '本月': start.setUTCDate(1);break
        case '上月': end.setUTCDate(0);start.setTime(end.getTime());start.setUTCDate(1);break
      }
      from.value=start.toISOString().slice(0,10)
      to.value=end.toISOString().slice(0,10)
      void reloadOverview(from.value,to.value)
    }
    function validRange() {
      if(!from.value||!to.value)return false
      const days=(Date.parse(to.value)-Date.parse(from.value))/86_400_000
      return days>=0&&days<366
    }
    function custom(key:'from'|'to',value:string) {
      (key==='from'?from:to).value=value
      if(validRange()) void reloadOverview(from.value,to.value)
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
              <Input type="date" aria-label="开始日期" class="h-8 w-36" value={from.value} onValueChange={(value:string)=>custom('from',value)} />
              <span class="text-muted-foreground">至</span>
              <Input type="date" aria-label="结束日期" class="h-8 w-36" value={to.value} onValueChange={(value:string)=>custom('to',value)} />
              {from.value&&to.value&&!validRange() && <span class="text-xs text-destructive">请选择有效的日期范围，最多 366 天</span>}
            </div>
          ) : null}
        </div>
      )
    }
  },
})
