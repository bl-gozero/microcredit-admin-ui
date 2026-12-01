'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Download, Search } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export type Column<T> = {
  key: string
  header: string
  className?: string
  render?: (row: T) => ReactNode
}

export type Filter = { key: string; label: string; options: readonly string[] }

const ALL = '__all__'

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  rowKey,
  searchKeys = [],
  searchPlaceholder = '搜索',
  filters = [],
  pageSize = 10,
  toolbar,
  exportName,
}: {
  columns: Column<T>[]
  data: T[]
  rowKey: keyof T
  searchKeys?: (keyof T)[]
  searchPlaceholder?: string
  filters?: Filter[]
  pageSize?: number
  toolbar?: ReactNode
  exportName?: string
}) {
  const [query, setQuery] = useState('')
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.filter((row) => {
      if (q && !searchKeys.some((k) => String(row[k] ?? '').toLowerCase().includes(q))) return false
      return Object.entries(filterValues).every(([k, v]) => !v || v === ALL || String(row[k]) === v)
    })
  }, [data, query, filterValues, searchKeys])

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const rows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)

  function exportCsv() {
    const exportable = columns.filter((c) => c.key !== 'actions')
    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [
      exportable.map((c) => escape(c.header)).join(','),
      ...filtered.map((r) => exportable.map((c) => escape(r[c.key])).join(',')),
    ].join('\n')
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${exportName ?? 'export'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-2 border-b p-3 lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          {searchKeys.length > 0 ? (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                aria-label={searchPlaceholder}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(0)
                }}
                placeholder={searchPlaceholder}
                className="pl-8"
              />
            </div>
          ) : null}
          {filters.map((f) => (
            <Select
              key={f.key}
              value={filterValues[f.key] ?? ALL}
              onValueChange={(v) => {
                setFilterValues((prev) => ({ ...prev, [f.key]: String(v ?? ALL) }))
                setPage(0)
              }}
              items={[{ value: ALL, label: `${f.label}：全部` }, ...f.options.map((o) => ({ value: o, label: `${f.label}：${o}` }))]}
            >
              <SelectTrigger className="min-w-36" aria-label={f.label}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{`${f.label}：全部`}</SelectItem>
                {f.options.map((o) => (
                  <SelectItem key={o} value={o}>
                    {`${f.label}：${o}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {toolbar}
          <Button variant="outline" onClick={exportCsv}>
            <Download data-icon="inline-start" /> 导出
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              {columns.map((c) => (
                <TableHead key={c.key} className={cn('h-10 px-3 text-xs whitespace-nowrap', c.className)}>
                  {c.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  暂无符合条件的数据
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={String(row[rowKey])}>
                  {columns.map((c) => (
                    <TableCell key={c.key} className={cn('px-3 whitespace-nowrap', c.className)}>
                      {c.render ? c.render(row) : String(row[c.key] ?? '')}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-sm text-muted-foreground">
        <span>
          共 <span className="font-medium text-foreground tabular-nums">{filtered.length}</span> 条
        </span>
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            {safePage + 1} / {pageCount}
          </span>
          <Button variant="outline" size="icon-sm" aria-label="上一页" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="下一页"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(safePage + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </Card>
  )
}
