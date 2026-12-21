import { defineComponent, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/admin/shared'
import { apiData, canViewPage } from '@/lib/admin-auth'
import { formatAdminTime } from '@/lib/admin-time'

type Entry = {
  applicationId: number
  code: string
  phone: string
  email: string
  wallet: string
  accountLast4: string
  contactOne: string
  contactTwo: string
  contactOneName: string
  contactTwoName: string
  settled: boolean
  createdAt: string
}

const fields = [
  ['code', '申请编号'], ['phone', '用户手机号'], ['email', '邮箱'],
  ['wallet', '收款账号'], ['contact', '紧急联系人手机号'],
] as const
const emptyFilters = () => ({ code: '', phone: '', email: '', wallet: '', contact: '', status: '' })

function contactLabel(name?: string, phone?: string) {
  const contactName = name?.trim()
  const contactPhone = phone?.trim()
  if (!contactPhone) return contactName || '—'
  return <span dir="ltr" class="inline-flex items-baseline gap-1">
    <bdi>{contactName || '姓名未记录'}</bdi>
    <span aria-hidden="true">-</span>
    <bdi dir="ltr">{contactPhone}</bdi>
  </span>
}

export default defineComponent({
  setup() {
    const filters = reactive(emptyFilters())
    let applied = emptyFilters()
    const rows = ref<Entry[]>([])
    const total = ref(0)
    const page = ref(1)
    const busy = ref(false)
    const error = ref('')
    async function load(next: number) {
      if (busy.value) return
      busy.value = true
      error.value = ''
      try {
        const result = await apiData<{ items: Entry[]; total: number }>(
          'operations/overdue-blacklist/search', 'POST', { ...applied, page: next },
        )
        page.value = next
        rows.value = result.items
        total.value = result.total
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '黑名单加载失败'
      } finally {
        busy.value = false
      }
    }
    function search() {
      applied = { ...filters }
      void load(1)
    }
    onMounted(() => load(1))
    const columns = ['申请编号', '用户手机号', '邮箱', '收款账号', '紧急联系人 1', '紧急联系人 2', '结清状态', '入名单时间', '操作']
    return () => <>
      <PageHeader title="黑名单管理" description="查看曾超过 30 天未结清的申请及其当前结清状态。" />
      <section class="min-w-0 overflow-hidden rounded-xl border bg-card">
        <form class="flex flex-wrap items-end gap-3 border-b p-4" onSubmit={(event) => { event.preventDefault(); search() }}>
          {fields.map(([key, label]) => <label key={key} class="grid min-w-36 flex-1 gap-1.5 text-sm">
            {label}
            <Input value={filters[key]} onValueChange={(value: string) => { filters[key] = value }} />
          </label>)}
          <label class="grid gap-1.5 text-sm">结清状态
            <select class="h-9 rounded-md border bg-background px-3" value={filters.status} onChange={(event) => { filters.status = (event.target as HTMLSelectElement).value }}>
              <option value="">全部</option><option value="open">未结清</option><option value="settled">已结清</option>
            </select>
          </label>
          <div class="flex gap-2">
            <Button nativeType="submit" disabled={busy.value}>搜索</Button>
            <Button nativeType="button" variant="outline" disabled={busy.value} onClick={() => { Object.assign(filters, emptyFilters()); search() }}>重置</Button>
          </div>
        </form>
        {error.value && <p class="px-4 py-3 text-sm text-destructive" role="alert">{error.value}</p>}
        {busy.value && <p class="px-4 py-3 text-sm text-muted-foreground" role="status">正在加载…</p>}
        <div class="overflow-x-auto">
          <table class="w-full whitespace-nowrap text-left text-sm">
            <thead class="bg-muted/50"><tr>{columns.map(label => <th key={label} class="px-4 py-3 font-medium">{label}</th>)}</tr></thead>
            <tbody>
              {rows.value.map(row => <tr key={row.applicationId} class="border-t hover:bg-muted/30">
                {[row.code, row.phone, row.email, row.wallet || (row.accountLast4 ? `•••• ${row.accountLast4}` : ''), contactLabel(row.contactOneName, row.contactOne), contactLabel(row.contactTwoName, row.contactTwo)].map((value, index) =>
                  <td key={index} class="px-4 py-3 tabular-nums">{value || '—'}</td>)}
                <td class="px-4 py-3"><span class={row.settled ? 'rounded-full bg-muted px-2 py-1' : 'rounded-full bg-destructive/10 px-2 py-1 text-destructive'}>{row.settled ? '已结清' : '未结清'}</span></td>
                <td class="px-4 py-3">{formatAdminTime(row.createdAt)}</td>
                <td class="px-4 py-3">{canViewPage('/applications') && <RouterLink class="text-primary hover:underline" to={{ path: '/applications', query: { search: row.code } }}>查看申请</RouterLink>}</td>
              </tr>)}
              {!busy.value && !error.value && !rows.value.length && <tr><td colspan={columns.length} class="p-8 text-center text-muted-foreground">暂无记录</td></tr>}
            </tbody>
          </table>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-sm">
          <span>共 {total.value} 条</span>
          <div class="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={busy.value || page.value === 1} onClick={() => load(page.value - 1)}>上一页</Button>
            <span>第 {page.value} 页</span>
            <Button size="sm" variant="outline" disabled={busy.value || page.value * 20 >= total.value} onClick={() => load(page.value + 1)}>下一页</Button>
          </div>
        </div>
      </section>
    </>
  },
})
