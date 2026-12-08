import { apiData, canOperatePage } from '@/lib/admin-auth'
import { defineComponent, shallowRef } from 'vue'
import { Smartphone } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { Notice, StatusBadge } from '@/components/admin/shared'
import { loadPhoneModel, phoneModels, reloadResource } from '@/lib/page-data'
import { PhoneModelDialog } from '@/components/modules/phone-model-create'
import { money } from '@/lib/format'

type PM = (typeof phoneModels)[number]

const Simulator = defineComponent({
  name: "Simulator",
  inheritAttrs: false,
  setup(_, { attrs }) {
    const modelIdState = shallowRef((attrs.models as PM[])[0]?.id ?? '')
    const setModelId = (next: typeof modelIdState.value | ((previous: typeof modelIdState.value) => typeof modelIdState.value)) => {
      modelIdState.value = typeof next === "function" ? next(modelIdState.value) : next
    }
    const amountState = shallowRef(2000)
    const setAmount = (next: typeof amountState.value | ((previous: typeof amountState.value) => typeof amountState.value)) => {
      amountState.value = typeof next === "function" ? next(amountState.value) : next
    }

    function render({ models }: { models: PM[] }) {
      const modelId = models.some(x=>x.id===modelIdState.value) ? modelIdState.value : models[0]?.id ?? ''
      const amount = amountState.value
      const m = models.find((x) => x.id === modelId)
      const pass = m?.status === '已启用' && amount <= m.limit
      return (
        <Card class="h-fit">
          <CardHeader>
            <CardTitle class="flex items-center gap-2 text-sm">
              <Smartphone class="size-4" aria-hidden="true" /> 自动额度评估模拟
            </CardTitle>
            <CardDescription class="text-xs">系统根据用户设备型号匹配型号库，自动给出可借额度。</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-3 text-sm">
            <div class="flex flex-col gap-1.5">
              <Label for="sim-model">用户设备型号</Label>
              <select id="sim-model" value={modelId} onChange={(e: Event) => setModelId((e.target as HTMLInputElement).value)} class="h-9 rounded-md border bg-background px-2 text-sm">
                {models.map((x) => (
                  <option key={x.id} value={x.id}>
                    {[x.brand,x.model].filter(value=>value&&value!=='—').join(' ')}{x.storage&&x.storage!=='—'?`（${x.storage}）`:''}
                  </option>
                ))}
              </select>
            </div>
            <div class="flex flex-col gap-1.5">
              <Label for="sim-amount">申请金额</Label>
              <input id="sim-amount" type="number" min={0} step={100} value={amount} onChange={(e: Event) => setAmount(Number((e.target as HTMLInputElement).value))} class="h-9 rounded-md border bg-background px-2 tabular-nums" />
            </div>
            <dl class="grid grid-cols-2 gap-2 rounded-md bg-muted/60 p-3">
              <dt class="text-muted-foreground">型号库额度</dt>
              <dd class="text-right font-medium tabular-nums">{money(m?.limit ?? Number.NaN)}</dd>
              <dt class="text-muted-foreground">型号状态</dt>
              <dd class="text-right">
                <StatusBadge status={m?.status ?? '—'} />
              </dd>
              <dt class="text-muted-foreground">评估结果</dt>
              <dd class="text-right">
                <StatusBadge status={m ? (pass ? '审核通过' : '审核未通过') : '—'} />
              </dd>
            </dl>
            {m && !pass ? <Notice tone="danger">{m.status !== '已启用' ? '该型号已停用，不支持借款。' : `申请金额超过型号额度，建议额度 ${money(m.limit)}。`}</Notice> : null}
          </CardContent>
        </Card>
      )
    }
    return () => render(attrs as never)
  },
})

export const ReviewModule = defineComponent({
  name: "ReviewModule",
  inheritAttrs: false,
  setup() {
    const refreshing=shallowRef(false)
    const refreshFailed=shallowRef(false)
    const updatingStatus=shallowRef(false)
    function modelSaved() {
      ElMessage.success('型号已保存')
      void refreshModels()
    }
    async function updateStatus(id: string, enabled: boolean) {
      if (updatingStatus.value || refreshing.value || !canOperatePage()) return
      updatingStatus.value=true
      try {
        const row=await loadPhoneModel(id)
        await apiData('phone-models/'+encodeURIComponent(id),'PATCH',{title:row.title,status:enabled?'active':'disabled',data:row.data})
        await refreshModels()
      } catch (cause) {
        ElMessage.error(cause instanceof Error ? cause.message : '型号状态保存失败')
      } finally { updatingStatus.value=false }
    }
    async function refreshModels() {
      if (refreshing.value) return
      refreshing.value=true
      try {
        await reloadResource('phone-models')
        refreshFailed.value=false
      } catch {
        refreshFailed.value=true
      } finally {refreshing.value=false}
    }

    return () => {
      const rows = phoneModels
      const brands = (() => [...new Set(phoneModels.map((p) => p.brand))])()

      const columns: Column<PM>[] = [
        { key: 'brand', header: '品牌' },
        { key: 'model', header: '型号', render: (r) => <span class="font-medium">{r.model}</span> },
        { key: 'year', header: '上市年份' },
        { key: 'storage', header: '存储' },
        { key: 'limit', header: '可借额度', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.limit)}</span> },
        { key: 'matched', header: '匹配用户数', className: 'text-right', render: (r) => <span class="tabular-nums">{r.matched}</span> },
        { key: 'updatedAt', header: '更新时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.updatedAt}</span> },
        {
          key: 'status',
          header: '启用',
          render: (r) => (
            <Switch
              checked={r.status === '已启用'}
              aria-label={`启用型号 ${r.model}`}
              disabled={!canOperatePage() || refreshing.value || updatingStatus.value} onCheckedChange={(v: boolean) => void updateStatus(r.id,v)}
            />
          ),
        },
      ]
      if (canOperatePage()) columns.push({ key:'actions', header:'操作', render:r=><PhoneModelDialog modelId={r.id} disabled={refreshing.value || updatingStatus.value} onSaved={modelSaved} /> })

      return (
        <Tabs defaultValue="models">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="models">手机型号库</TabsTrigger>
              <TabsTrigger value="simulate">额度评估模拟</TabsTrigger>
            </TabsList>
            {canOperatePage()&&<PhoneModelDialog disabled={refreshing.value || updatingStatus.value} onSaved={modelSaved} />}
          </div>
          {refreshFailed.value&&<div role="alert" class="flex items-center gap-2 text-sm">
            <span>型号已保存，列表刷新失败。</span>
            <Button variant="link" disabled={refreshing.value} onClick={refreshModels}>重试刷新</Button>
          </div>}
          <TabsContent value="models">
            <DataTable
              columns={columns}
              data={rows}
              rowKey="id"
              exportName="手机型号库"
              searchKeys={['model', 'brand', 'id']}
              searchPlaceholder="品牌 / 型号"
              filters={[{ key: 'brand', label: '品牌', options: brands }]}
            />
          </TabsContent>
          <TabsContent value="simulate" class="grid gap-4 lg:grid-cols-[400px_1fr]">
            <Simulator models={rows} />
            <Notice>
              审核规则：贷款审核由系统根据手机型号库自动完成。用户设备型号在库且已启用、申请金额不超过型号额度时自动通过；型号不在库时命中风险规则「手机型号不在型号库」并转人工复核。
            </Notice>
          </TabsContent>
        </Tabs>
      )
    }
  },
})
