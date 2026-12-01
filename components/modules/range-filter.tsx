'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'

const RANGES = ['今日', '昨日', '最近七天', '最近三十天', '本月', '上月', '自定义'] as const

export function RangeFilter() {
  const [range, setRange] = useState<(typeof RANGES)[number]>('今日')
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="radiogroup" aria-label="统计时间范围" className="inline-flex flex-wrap rounded-md border bg-card p-0.5">
        {RANGES.map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={range === r}
            onClick={() => setRange(r)}
            className={cn(
              'rounded px-2.5 py-1 text-xs font-medium transition-colors',
              range === r ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {r}
          </button>
        ))}
      </div>
      {range === '自定义' ? (
        <div className="flex items-center gap-1.5">
          <Input type="date" aria-label="开始日期" className="h-8 w-36" defaultValue="2026-01-01" />
          <span className="text-muted-foreground">至</span>
          <Input type="date" aria-label="结束日期" className="h-8 w-36" defaultValue="2026-01-12" />
        </div>
      ) : null}
    </div>
  )
}
