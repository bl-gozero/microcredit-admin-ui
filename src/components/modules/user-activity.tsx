import { defineComponent, onBeforeUnmount, ref, watch } from 'vue'
import { ElPagination } from 'element-plus'
import { Button } from '@/components/ui/button'
import { apiData } from '@/lib/admin-auth'
import { formatAdminTime } from '@/lib/admin-time'

type Activity = { id: number; behavior: string; route: string; requestedAt: string }
type ActivityPage = { items: Activity[]; total: number }
const pageSize = 20

export const UserActivity = defineComponent({
  props: { userId: { type: String, required: true } },
  setup(props) {
    const page = ref(1)
    const rows = ref<Activity[]>([])
    const total = ref(0)
    const loading = ref(false)
    const error = ref('')
    let requestId = 0

    async function load() {
      const id = ++requestId
      loading.value = true
      error.value = ''
      try {
        const result = await apiData<ActivityPage>(
          `users/${encodeURIComponent(props.userId)}/activity?page=${page.value}&pageSize=${pageSize}`,
        )
        if (id !== requestId) return
        rows.value = result.items
        total.value = result.total
      } catch (err) {
        if (id === requestId) error.value = err instanceof Error ? err.message : '操作记录加载失败'
      } finally {
        if (id === requestId) loading.value = false
      }
    }

    watch(page, load, { immediate: true })
    onBeforeUnmount(() => { requestId++ })

    return () => <section class="overflow-hidden rounded-lg border bg-card">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[560px] table-fixed text-center text-sm">
          <thead class="border-b bg-muted/60 text-muted-foreground">
            <tr>{['行为', 'API', '请求时间'].map(title =>
              <th key={title} scope="col" class="border-r px-4 py-3 last:border-r-0">{title}</th>,
            )}</tr>
          </thead>
          <tbody>
            {loading.value ? <tr><td colspan={3} class="p-6" role="status">正在加载操作记录…</td></tr>
              : error.value ? <tr><td colspan={3} class="p-6">
                <p role="alert" class="mb-2 text-destructive">{error.value}</p>
                <Button variant="outline" size="sm" onClick={load}>重试</Button>
              </td></tr>
              : rows.value.length === 0 ? <tr><td colspan={3} class="p-6 text-muted-foreground">暂无操作记录</td></tr>
              : rows.value.map(row => <tr key={row.id} class="border-b last:border-b-0">
                <td class="border-r px-4 py-3">{row.behavior}</td>
                <td class="break-all border-r px-4 py-3 text-muted-foreground">{row.route}</td>
                <td class="px-4 py-3 tabular-nums text-muted-foreground">{formatAdminTime(row.requestedAt)}</td>
              </tr>)}
          </tbody>
        </table>
      </div>
      {total.value > pageSize && !error.value && <ElPagination currentPage={page.value}
        pageSize={pageSize} total={total.value} layout="prev, pager, next" disabled={loading.value}
        class="justify-end border-t p-3" {...{ 'onUpdate:currentPage': (value: number) => { page.value = value } }} />}
    </section>
  },
})
