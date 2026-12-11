import { defineComponent, onMounted, ref } from 'vue'
import { PageHeader } from '@/components/admin/shared'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { apiData, canOperatePage } from '@/lib/admin-auth'
import { formatAdminTime } from '@/lib/admin-time'

type Release = {
  id: number
  kind: 'apk' | 'wgt'
  versionCode: number
  versionName: string
  minNativeCode: number
  maxNativeCode: number
  notes: string
  downloadUrl?: string
  status: 'draft' | 'published' | 'withdrawn'
  size: number
  sha256: string
  updatedAt: string
}
const statusLabels = { draft:'草稿', published:'已发布', withdrawn:'已撤回' }
const control = 'w-full rounded-md border bg-background px-3 py-2 text-sm'

export default defineComponent({
  setup() {
    const items = ref<Release[]>([])
    const hasMore = ref(false), loading = ref(false), working = ref(false)
    const error = ref(''), notice = ref('')
    const editing = ref(false), kind = ref<'apk'|'wgt'>('apk')
    const selected = ref<Release>()
    const confirming = ref(false)
    const filter = 'app-releases'

    function report(cause:unknown) {
      error.value = cause instanceof Error ? cause.message : '版本管理请求失败'
    }

    async function load(more=false) {
      if (loading.value) return
      loading.value = true
      error.value = ''
      try {
        const before = more ? items.value.at(-1)?.id : undefined
        const result = await apiData<{items:Release[];hasMore:boolean}>(filter+(before?'?before='+before:''))
        items.value = more ? [...items.value,...result.items] : result.items
        hasMore.value = result.hasMore
      } catch (cause) { report(cause) }
      finally { loading.value = false }
    }

    async function saveDraft(event:SubmitEvent) {
      event.preventDefault()
      if (working.value) return
      const data = new FormData(event.currentTarget as HTMLFormElement)
      working.value = true
      error.value = ''
      notice.value = ''
      try {
        await apiData(filter,'POST',{
          kind:kind.value,
          versionCode:Number(data.get('versionCode')),
          versionName:data.get('versionName'),
          minNativeCode:Number(data.get('minNativeCode')),
          maxNativeCode:Number(data.get('maxNativeCode')),
          notes:data.get('notes'),
          downloadUrl:data.get('downloadUrl'),
        })
        editing.value = false
        notice.value = '版本已保存为草稿'
        await load()
      } catch (cause) { report(cause) }
      finally { working.value = false }
    }

    async function changeRelease() {
      const item = selected.value
      if (!item || working.value) return
      const action = item.status==='draft'?'publish':'withdraw'
      working.value = true
      error.value = ''
      notice.value = ''
      try {
        await apiData(filter+'/'+item.id+'/'+action,'POST',{})
        confirming.value = false
        selected.value = undefined
        notice.value = action==='publish'?'版本已发布':'版本已撤回'
        await load()
      } catch (cause) { report(cause) }
      finally { working.value = false }
    }

    onMounted(()=>void load())
    return () => <>
      <PageHeader title="App 版本管理" description="管理双模式 Android 测试包的 APK 和 WGT 更新。" />
      <div class="flex flex-wrap gap-2">
        {canOperatePage('/app-releases')&&<Button disabled={working.value} onClick={()=>{editing.value=!editing.value;kind.value='apk';error.value=''}}>{editing.value?'取消新增':'新增版本'}</Button>}
        <Button variant="outline" disabled={loading.value||working.value} onClick={()=>void load()}>刷新</Button>
      </div>
      {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
      {notice.value&&<p role="status" class="text-sm">{notice.value}</p>}
      {editing.value&&<Card>
        <CardHeader><CardTitle>新增版本</CardTitle></CardHeader>
        <CardContent>
          <form class="grid max-w-2xl gap-4" onSubmit={saveDraft}>
            <label class="grid gap-1 text-sm">升级类型
              <select class={control} value={kind.value} disabled={working.value} onChange={event=>{kind.value=(event.target as HTMLSelectElement).value as 'apk'|'wgt'}}>
                <option value="apk">APK 整包升级</option><option value="wgt">WGT 热更新</option>
              </select>
            </label>
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="grid gap-1 text-sm">数字版本号<input class={control} name="versionCode" type="number" min="1" max="2147483647" required disabled={working.value}/></label>
              <label class="grid gap-1 text-sm">版本名称<input class={control} name="versionName" maxlength={40} required disabled={working.value}/></label>
              {kind.value==='wgt'&&<>
                <label class="grid gap-1 text-sm">最低兼容原生版本号<input class={control} name="minNativeCode" type="number" min="1" required disabled={working.value}/></label>
                <label class="grid gap-1 text-sm">最高兼容原生版本号<input class={control} name="maxNativeCode" type="number" min="1" required disabled={working.value}/></label>
              </>}
            </div>
            <label class="grid gap-1 text-sm">更新说明<textarea class={control} name="notes" rows={3} maxlength={1000} required disabled={working.value}/></label>
            <label class="grid gap-1 text-sm">下载地址
              <input class={control} name="downloadUrl" type="url" placeholder="http:// 或 https://" maxlength={2048} required disabled={working.value}/>
              <span class="text-xs text-muted-foreground">填写 App 可以直接下载的 HTTP 或 HTTPS 地址，支持 IP。</span>
            </label>
            <Button class="justify-self-start" nativeType="submit" disabled={working.value}>{working.value?'正在保存…':'保存草稿'}</Button>
          </form>
        </CardContent>
      </Card>}
      {confirming.value&&selected.value&&<Card>
        <CardHeader><CardTitle>{selected.value.status==='draft'?'确认发布':'确认撤回'} {selected.value.versionName}</CardTitle></CardHeader>
        <CardContent class="flex gap-2">
          <Button disabled={working.value} onClick={()=>void changeRelease()}>确认</Button>
          <Button variant="outline" disabled={working.value} onClick={()=>{confirming.value=false;selected.value=undefined}}>取消</Button>
        </CardContent>
      </Card>}
      <Card>
        <CardContent class="overflow-x-auto p-0">
          <table class="w-full text-left text-sm">
            <thead class="border-b bg-muted/50"><tr>{['版本','类型','状态','更新说明','更新时间','操作'].map(title=><th class="p-3" key={title}>{title}</th>)}</tr></thead>
            <tbody>
              {!items.value.length&&<tr><td colspan={6} class="p-6 text-center text-muted-foreground">{loading.value?'正在加载…':error.value?'':'暂无版本记录'}</td></tr>}
              {items.value.map(item=><tr key={item.id} class="border-b align-top">
                <td class="whitespace-nowrap p-3">{item.versionName} ({item.versionCode})</td>
                <td class="whitespace-nowrap p-3">{item.kind==='apk'?'APK':'WGT'}{item.kind==='wgt'&&<div class="text-xs text-muted-foreground">原生 {item.minNativeCode}–{item.maxNativeCode}</div>}</td>
                <td class="whitespace-nowrap p-3">{statusLabels[item.status]}</td>
                <td class="min-w-36 whitespace-pre-wrap break-words p-3">{item.notes}
                  {item.downloadUrl&&<div class="mt-1 max-w-64 truncate text-xs text-muted-foreground" title={item.downloadUrl}>{item.downloadUrl}</div>}
                </td>
                <td class="whitespace-nowrap p-3">{formatAdminTime(item.updatedAt)}</td>
                <td class="whitespace-nowrap p-3">
                  {canOperatePage('/app-releases')&&item.status!=='withdrawn'&&<Button variant="outline" size="sm" disabled={working.value} onClick={()=>{selected.value=item;confirming.value=true;error.value=''}}>
                    {item.status==='draft'?'发布':'撤回'}
                  </Button>}
                </td>
              </tr>)}
            </tbody>
          </table>
          {hasMore.value&&<div class="p-3 text-center"><Button variant="ghost" disabled={loading.value} onClick={()=>void load(true)}>加载更多</Button></div>}
        </CardContent>
      </Card>
    </>
  },
})
