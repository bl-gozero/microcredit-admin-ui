import { adminTimeZoneLabel, isFormattedAdminTime } from '@/lib/admin-time'
import { defineComponent, shallowRef, type VNodeChild } from 'vue'
import { Download, Search } from 'lucide-vue-next'
import { ElInput, ElMessage, ElOption, ElPagination, ElSelect, ElTable, ElTableColumn } from 'element-plus'
import { Button } from '@/components/ui/button'
import { searchBusinessUsers } from '@/lib/page-data'

export type Column<T> = {
  key: string
  header: string
  className?: string
  render?: (row: T) => VNodeChild
}

export type Filter = { key: string; label: string; options: readonly (string | {value:string;label:string})[] }

const ALL = '__all__'

export const DataTable = defineComponent({
  name: "DataTable",
  inheritAttrs: false,
  setup(_, { attrs }) {
    const queryState = shallowRef(typeof attrs.initialQuery==='string'?attrs.initialQuery:'')
    const userQuery = shallowRef('')
    const matchedUsers = shallowRef<Set<string> | null>(null)
    const searchingUsers = shallowRef(false)
    let userSearchSequence = 0
    async function filterUsers(resource:string) {
      const sequence=++userSearchSequence
      const value=userQuery.value.trim()
      if (!value) {
        matchedUsers.value=null
        searchingUsers.value=false
        return
      }
      searchingUsers.value=true
      try {
        const ids=await searchBusinessUsers(resource,value)
        if (sequence===userSearchSequence) {
          matchedUsers.value=ids
          setPage(0)
        }
      } catch (error) {
        if (sequence===userSearchSequence) ElMessage.error(error instanceof Error?error.message:'用户查询失败')
      } finally {
        if (sequence===userSearchSequence) searchingUsers.value=false
      }
    }
    const setQuery = (next: typeof queryState.value | ((previous: typeof queryState.value) => typeof queryState.value)) => {
      queryState.value = typeof next === "function" ? next(queryState.value) : next
    }
    const filterValuesState = shallowRef<Record<string, string>>({})
    const setFilterValues = (next: typeof filterValuesState.value | ((previous: typeof filterValuesState.value) => typeof filterValuesState.value)) => {
      filterValuesState.value = typeof next === "function" ? next(filterValuesState.value) : next
    }
    const pageState = shallowRef(0)
    const setPage = (next: typeof pageState.value | ((previous: typeof pageState.value) => typeof pageState.value)) => {
      pageState.value = typeof next === "function" ? next(pageState.value) : next
    }

    function render<T extends Record<string, unknown>>({
  columns,
  data,
  rowKey,
  searchKeys = [],
  exactSearchKeys = [],
  numericSearchKey,
  searchPlaceholder = '搜索',
  filters = [],
  pageSize = 10,
  toolbar,
  exportName,
  exportColumns,
  emptyText = '暂无符合条件的数据',
  userSearchResource,
  rowUserIds,
}: {
  columns: Column<T>[]
  data: T[]
  rowKey: keyof T
  searchKeys?: (keyof T)[]
  exactSearchKeys?: (keyof T)[]
  numericSearchKey?: keyof T
  searchPlaceholder?: string
  filters?: Filter[]
  pageSize?: number
  toolbar?: VNodeChild
  exportName?: string
  exportColumns?: Column<T>[]
  emptyText?: string
  userSearchResource?: string
  rowUserIds?: (row: T) => string[]
}) {
      const query = queryState.value
      const filterValues = filterValuesState.value
      const page = pageState.value

      const filtered = (() => {
        const q = query.trim().toLowerCase()
        return data.filter((row) => {
          const matchingUsers = matchedUsers.value
          if (matchingUsers) {
            const ids = rowUserIds?.(row) ?? [String(userSearchResource==='users'?row.id:row.userId)]
            if (!ids.some(id => matchingUsers.has(id))) return false
          }
          if (q) {
            const matches = numericSearchKey && /^\d+$/.test(q)
              ? String(row[numericSearchKey]) === q
              : exactSearchKeys.some((k) => String(row[k] ?? '').toLowerCase() === q) ||
                searchKeys.some((k) => String(row[k] ?? '').toLowerCase().includes(q))
            if (!matches) return false
          }
          return Object.entries(filterValues).every(([k, v]) => !v || v === ALL || String(row[k]) === v)
        })
      })()

      const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
      const safePage = Math.min(page, pageCount - 1)
      const rows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)

      function exportCsv() {
        const exportable = (exportColumns ?? columns).filter((c) => c.key !== 'actions')
        const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
        const csv = [
          exportable.map((c) => escape(filtered.some(row=>isFormattedAdminTime(row[c.key]))
            ? c.header + "（" + adminTimeZoneLabel.value + "）" : c.header)).join(','),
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
        <section class="admin-data-table min-w-0 overflow-hidden rounded-xl border bg-card">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b p-4">
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {userSearchResource ? <form class="flex gap-2" onSubmit={(event:Event)=>{event.preventDefault();void filterUsers(userSearchResource)}}>
                <ElInput modelValue={userQuery.value} clearable aria-label="按用户查询" placeholder="用户 ID / 手机号"
                  {...{'onUpdate:modelValue':(value:string)=>{userQuery.value=value;if(!value)void filterUsers(userSearchResource)}}} />
                <button type="submit" class="shrink-0 rounded border px-2" disabled={searchingUsers.value}>查找用户</button>
              </form> : null}
              {searchKeys.length > 0 || exactSearchKeys.length > 0 || numericSearchKey ? (
                <div class="w-full sm:w-64">
                  <ElInput
                    modelValue={query}
                    aria-label={searchPlaceholder}
                    placeholder={searchPlaceholder}
                    clearable
                    {...{ 'onUpdate:modelValue': (value: string) => { setQuery(value)
                      setPage(0) } }}
                    v-slots={{ prefix: () => <Search class="size-4" aria-hidden="true" /> }}
                  />
                </div>
              ) : null}
              {filters.map(filter => (
                <div class="w-36 max-w-full" key={filter.key}>
                  <ElSelect
                    aria-label={filter.label}
                    modelValue={filterValues[filter.key] ?? ALL}
                    {...{ 'onUpdate:modelValue': (value: string) => {
                      setFilterValues(previous => ({ ...previous, [filter.key]: value }))
                      setPage(0)
                    } }}
                  >
                    <ElOption value={ALL} label={`${filter.label}：全部`} />
                    {filter.options.map(option => {
                      const {value,label}=typeof option==='string'?{value:option,label:option}:option
                      return <ElOption key={value} value={value} label={`${filter.label}：${label}`} />
                    })}
                  </ElSelect>
                </div>
              ))}
            </div>
            <div class="flex items-center gap-2">
              {toolbar}
              <Button variant="outline" onClick={exportCsv}>
                <Download aria-hidden="true" /> 导出
              </Button>
            </div>
          </div>
          <ElTable data={rows} rowKey={(row: T) => String(row[rowKey])} emptyText={emptyText}>
            {columns.map(column => (
              <ElTableColumn
                key={column.key}
                prop={column.key}
                label={column.header}
                minWidth={column.key === 'actions' ? 160 : 115}
                align={column.className?.includes('text-right') ? 'right' : 'left'}
                v-slots={{ default: ({ row }: { row: T }) =>
                  column.render ? column.render(row) : String(row[column.key] ?? '') }}
              />
            ))}
          </ElTable>
          <div class="flex min-h-14 flex-wrap items-center justify-end px-4">
            <ElPagination
              small
              layout="total, prev, pager, next"
              total={filtered.length}
              pageSize={pageSize}
              currentPage={safePage + 1}
              pagerCount={5}
              {...{ 'onUpdate:currentPage': (pageNumber: number) => setPage(pageNumber - 1) }}
            />
          </div>
        </section>
      )
    }
    return () => render(attrs as never)
  },
})
