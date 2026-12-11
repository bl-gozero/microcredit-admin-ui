import { formatAdminTime } from '@/lib/admin-time'
import { computed, defineComponent, ref, watch } from 'vue'
import { ElDialog, ElMessage, ElPagination } from 'element-plus'
import { ActionDialog } from '@/components/admin/action-dialog'
import { ArticleEditor, ArticlePreview, type ArticleBlock } from '@/components/admin/article-editor'
import { PageHeader } from '@/components/admin/shared'
import { Button } from '@/components/ui/button'
import { apiData, canOperatePage } from '@/lib/admin-auth'

export default defineComponent({
  setup() {
    const categories: Record<string, string> = {
      faq: '常见问题', news: '企业动态', license: '金融服务许可', security: '数据安全认证',
      registration: '营业执照', partners: '合作机构证明',
      'privacy-policy': '隐私政策', 'user-agreement': '用户协议', 'loan-agreement': '贷款协议',
      'ledger-user-agreement': '记账用户协议', 'ledger-privacy-policy': '记账隐私政策',
    }
    const statuses: Record<string, string> = { draft: '草稿', published: '已发布', withdrawn: '已撤回' }
    type Article = { id: number; category: string; title: string; blocks?: ArticleBlock[]; status: string; publishedAt?: string }
    const rows = ref<Article[]>([])
    const category = ref(''), status = ref(''), page = ref(1), pageSize = ref(20), total = ref(0)
    const loading = ref(false), listError = ref(''), saving = ref(false), detailBusy = ref(false), dialogError = ref('')
    const uploading = ref(false)
    const busy = computed(() => saving.value || uploading.value)
    const mode = ref<'view' | 'edit' | 'new' | ''>('')
    const selected = ref<Article | null>(null)
    const faqAnswer = ref('')
    const dialogOpen = computed({ get: () => !!mode.value, set: value => { if (!value) mode.value = '' } })
    let requestVersion = 0
    let detailVersion = 0
    const formatTime = formatAdminTime
    const message = (error: unknown) => error instanceof Error ? error.message : '请求失败'

    async function load() {
      const version = ++requestVersion
      loading.value = true
      listError.value = ''
      try {
        const result = await apiData<{items: Article[]; total: number; pageSize: number}>(
          'articles?' + new URLSearchParams({ category: category.value, status: status.value, page: String(page.value) }),
        )
        if (version !== requestVersion) return
        rows.value = result.items
        total.value = result.total
        pageSize.value = result.pageSize
      } catch (error) {
        if (version === requestVersion) listError.value = message(error)
      } finally {
        if (version === requestVersion) loading.value = false
      }
    }
    watch(page, load, { immediate: true })
    function filter() {
      if (page.value === 1) void load()
      else page.value = 1
    }

    async function open(next: 'view' | 'edit' | 'new', row?: Article) {
      const version = ++detailVersion
      selected.value = row ? null : { id: 0, category: category.value === 'faq' ? 'faq' : 'news', title: '', blocks: [{ type: 'paragraph', text: '' }], status: 'draft' }
      faqAnswer.value = ''
      dialogError.value = ''
      detailBusy.value = !!row
      mode.value = next
      if (!row) return
      try {
        const data = await apiData<Article>('articles/' + row.id)
        if (version === detailVersion) {
          selected.value = { ...data, blocks: data.blocks ?? [] }
          if (data.category === 'faq') faqAnswer.value = data.blocks?.[0]?.text ?? ''
        }
      } catch (error) {
        if (version === detailVersion) dialogError.value = message(error)
      } finally {
        if (version === detailVersion) detailBusy.value = false
      }
    }

    async function save() {
      const article = selected.value
      if (!article || busy.value) return
      saving.value = true
      dialogError.value = ''
      try {
        const { id, category, title } = article
        const blocks = category === 'faq' ? [{ type: 'paragraph', text: faqAnswer.value }] : article.blocks
        await apiData(id ? 'articles/' + id : 'articles', id ? 'PATCH' : 'POST', { category, title, blocks })
        mode.value = ''
        ElMessage.success('文章已保存')
        await load()
      } catch (error) {
        dialogError.value = message(error)
      } finally {
        saving.value = false
      }
    }

    async function changeStatus(row: Article, reason: string) {
      const action = row.status === 'published' ? 'withdraw' : 'publish'
      await apiData('articles/' + row.id + '/' + action, 'POST', { reason })
      ElMessage.success(action === 'publish' ? '文章已发布' : '文章已撤回')
      await load()
    }

    return () => {
      const article = selected.value
      return <>
        <PageHeader title="内容管理" description="维护常见问题、企业动态及企业资质文章。" />
        <section class="overflow-hidden rounded-xl border bg-card">
          <div class="flex flex-wrap items-center gap-3 border-b p-4">
            <select value={category.value} aria-label="文章分类" class="h-9 rounded-md border bg-background px-3 text-sm"
              onChange={event => { category.value = (event.target as HTMLSelectElement).value; filter() }}>
              <option value="">全部分类</option>
              {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <select value={status.value} aria-label="发布状态" class="h-9 rounded-md border bg-background px-3 text-sm"
              onChange={event => { status.value = (event.target as HTMLSelectElement).value; filter() }}>
              <option value="">全部状态</option>
              {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            {canOperatePage() && <Button class="ml-auto" onClick={() => open('new')}>新增文章</Button>}
          </div>
          {listError.value && <div role="alert" class="flex items-center gap-2 p-4 text-sm text-destructive">
            {listError.value}<Button variant="outline" size="sm" onClick={load}>重试刷新</Button>
          </div>}
          {loading.value && <div role="status" class="px-4 py-2 text-sm text-muted-foreground">加载中…</div>}
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-muted text-muted-foreground"><tr>
                {['编号', '标题', '分类', '状态', '发布时间', '操作'].map(label => <th key={label} class="whitespace-nowrap px-4 py-3">{label}</th>)}
              </tr></thead>
              <tbody>
                {rows.value.map(row => <tr key={row.id} class="border-t">
                  <td class="px-4 py-2">{row.id}</td>
                  <td class="min-w-40 px-4 py-2">{row.title}</td>
                  <td class="whitespace-nowrap px-4 py-2">{categories[row.category]}</td>
                  <td class="whitespace-nowrap px-4 py-2">{statuses[row.status]}</td>
                  <td class="whitespace-nowrap px-4 py-2">{formatTime(row.publishedAt)}</td>
                  <td class="whitespace-nowrap px-4 py-2">
                    <Button variant="ghost" size="sm" onClick={() => open('view', row)}>查看</Button>
                    {canOperatePage() && <>
                      {row.status !== 'published' && <Button variant="ghost" size="sm" onClick={() => open('edit', row)}>编辑</Button>}
                      <ActionDialog title={row.status === 'published' ? '撤回文章' : '发布文章'} description={row.title}
                        trigger={<Button variant="ghost" size="sm">{row.status === 'published' ? '撤回' : '发布'}</Button>}
                        onConfirm={(reason: string) => changeStatus(row, reason)} />
                    </>}
                  </td>
                </tr>)}
                {!rows.value.length && !loading.value && <tr><td colspan={6} class="p-8 text-center text-muted-foreground">暂无文章</td></tr>}
              </tbody>
            </table>
          </div>
          {total.value > pageSize.value && <ElPagination currentPage={page.value} pageSize={pageSize.value} total={total.value} layout="prev, pager, next"
            class="p-4" {...{'onUpdate:currentPage': (value: number) => { page.value = value }}} />}
        </section>
        <ElDialog modelValue={dialogOpen.value} title={mode.value === 'view' ? '文章详情' : mode.value === 'new' ? '新增文章' : '编辑文章'}
          width="min(720px, 92vw)" closeOnClickModal={!busy.value} closeOnPressEscape={!busy.value} showClose={!busy.value}
          {...{'onUpdate:modelValue': (value: boolean) => { dialogOpen.value = value }}}>
          {detailBusy.value && <p role="status">加载中…</p>}
          {dialogError.value && <p role="alert" class="mb-3 text-destructive">{dialogError.value}</p>}
          {article && mode.value === 'view' && <article class="max-h-[65vh] space-y-4 overflow-y-auto">
            <h3 class="break-words text-lg font-semibold">{article.title}</h3>
            <p>{categories[article.category]} · {statuses[article.status]} · {formatTime(article.publishedAt)}</p>
            <ArticlePreview blocks={article.blocks ?? []} />
          </article>}
          {article && (mode.value === 'new' || mode.value === 'edit') && <form class="grid max-h-[70vh] gap-3 overflow-y-auto px-1" onSubmit={event => { event.preventDefault(); void save() }}>
            <label class="grid gap-1">分类<select value={article.category} class="rounded-md border bg-background p-2"
              onChange={event => { article.category = (event.target as HTMLSelectElement).value }}>
              {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <label class="grid gap-1">{article.category === 'faq' ? '问题' : '标题'}<input value={article.title} maxlength={160} required class="rounded-md border bg-background p-2"
              onInput={event => { article.title = (event.target as HTMLInputElement).value }} /></label>
            {article.category === 'faq'
              ? <label class="grid gap-1">答案<textarea rows={6} required value={faqAnswer.value} disabled={saving.value}
                  class="rounded-md border bg-background p-2"
                  onInput={event => { faqAnswer.value = (event.target as HTMLTextAreaElement).value }} /></label>
              : <ArticleEditor blocks={article.blocks ?? []} disabled={saving.value} onUploading={(value: boolean) => { uploading.value = value }} />}
            <div class="flex justify-end gap-2">
              <Button variant="outline" type="button" disabled={busy.value} onClick={() => { mode.value = '' }}>取消</Button>
              <Button nativeType="submit" disabled={busy.value}>保存</Button>
            </div>
          </form>}
        </ElDialog>
      </>
    }
  },
})
