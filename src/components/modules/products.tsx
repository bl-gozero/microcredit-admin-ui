import { defineComponent, shallowRef } from 'vue'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { FeeConfig } from '@/components/modules/fee-config'
import { products } from '@/lib/mock-data'
import { money } from '@/lib/format'

type P = (typeof products)[number]

const ProductDialog = defineComponent({
  name: "ProductDialog",
  inheritAttrs: false,
  setup() {
    return () => {
      const fields = [
        { id: 'name', label: '产品名称', placeholder: '如：7天极速贷' },
        { id: 'type', label: '产品类型', placeholder: '现金贷' },
        { id: 'min', label: '最低借款金额', placeholder: '500', type: 'number' },
        { id: 'max', label: '最高借款金额', placeholder: '6000', type: 'number' },
        { id: 'term', label: '借款期限', placeholder: '7天' },
        { id: 'sort', label: '展示排序', placeholder: '1', type: 'number' },
        { id: 'repay', label: '还款方式', placeholder: '到期一次性还款' },
        { id: 'region', label: '适用国家/地区', placeholder: '菲律宾' },
      ]
      return (
        <Dialog>
          <DialogTrigger render={<Button />}>
            <Plus data-icon="inline-start" /> 新建产品
          </DialogTrigger>
          <DialogContent class="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>新建贷款产品</DialogTitle>
              <DialogDescription>保存后为草稿状态，需提交审核后方可上线。费用规则请在「费用规则配置」中设置。</DialogDescription>
            </DialogHeader>
            <div class="grid gap-3 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.id} class="flex flex-col gap-1.5">
                  <Label for={`p-${f.id}`}>{f.label}</Label>
                  <Input id={`p-${f.id}`} placeholder={f.placeholder} type={f.type ?? 'text'} />
                </div>
              ))}
              <div class="flex flex-col gap-1.5 sm:col-span-2">
                <Label for="p-desc">产品描述 / 申请条件</Label>
                <Textarea id="p-desc" placeholder="例如：年满 18 周岁，已完成身份认证，设备在手机型号库内" />
              </div>
            </div>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>取消</DialogClose>
              <DialogClose render={<Button variant="secondary" />}>保存草稿</DialogClose>
              <DialogClose render={<Button />}>提交审核</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )
    }
  },
})

export const ProductsModule = defineComponent({
  name: "ProductsModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(products)
    const setRows = (next: typeof rowsState.value | ((previous: typeof rowsState.value) => typeof rowsState.value)) => {
      rowsState.value = typeof next === "function" ? next(rowsState.value) : next
    }

    return () => {
      const rows = rowsState.value
      const setStatus = (id: string, status: string) => setRows((p) => p.map((r) => (r.id === id ? { ...r, status } : r)))

      const columns: Column<P>[] = [
        { key: 'id', header: '产品编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'name', header: '产品名称', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'type', header: '产品类型' },
        { key: 'range', header: '借款金额范围', render: (r) => <span class="tabular-nums">{`${money(r.min)} – ${money(r.max)}`}</span> },
        { key: 'term', header: '借款期限' },
        { key: 'rate', header: '利率', render: (r) => `${r.rate}%` },
        { key: 'repayment', header: '还款方式' },
        { key: 'status', header: '产品状态', render: (r) => <StatusBadge status={r.status} /> },
        { key: 'createdAt', header: '创建时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.createdAt}</span> },
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) => (
            <div class="flex justify-end gap-3">
              <Button variant="link" size="sm" class="h-auto p-0">
                编辑
              </Button>
              {r.status === '已上线' ? (
                <ActionDialog
                  trigger={<Button variant="link" size="sm" class="h-auto p-0 text-destructive">下线</Button>}
                  title={`下线产品「${r.name}」`}
                  description="下线后用户将无法申请该产品，已放款借款不受影响。"
                  requireReason
                  destructive
                  confirmLabel="确认下线"
                  onConfirm={() => setStatus(r.id, '已下线')}
                />
              ) : r.status === '待审核' ? (
                <ActionDialog
                  trigger={<Button variant="link" size="sm" class="h-auto p-0">审核上线</Button>}
                  title={`审核并上线「${r.name}」`}
                  onConfirm={() => setStatus(r.id, '已上线')}
                />
              ) : (
                <ActionDialog
                  trigger={<Button variant="link" size="sm" class="h-auto p-0">提交审核</Button>}
                  title={`提交审核「${r.name}」`}
                  onConfirm={() => setStatus(r.id, '待审核')}
                />
              )}
            </div>
          ),
        },
      ]

      return (
        <Tabs defaultValue="list">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="list">产品列表</TabsTrigger>
              <TabsTrigger value="fees">费用规则配置</TabsTrigger>
            </TabsList>
            <ProductDialog />
          </div>
          <TabsContent value="list">
            <DataTable
              columns={columns}
              data={rows}
              rowKey="id"
              exportName="贷款产品"
              searchKeys={['id', 'name']}
              searchPlaceholder="产品编号 / 名称"
              filters={[{ key: 'status', label: '状态', options: ['草稿', '待审核', '已上线', '已下线'] }]}
            />
          </TabsContent>
          <TabsContent value="fees">
            <FeeConfig />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
