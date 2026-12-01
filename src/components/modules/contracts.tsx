import { defineComponent } from 'vue'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { contracts, contractTemplates } from '@/lib/mock-data'
import { money } from '@/lib/format'

type C = (typeof contracts)[number]
type T = (typeof contractTemplates)[number]

const contractCols: Column<C>[] = [
  { key: 'id', header: '合同编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'applicationId', header: '申请编号', render: (r) => <span class="font-mono text-xs">{r.applicationId}</span> },
  { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
  { key: 'amount', header: '借款金额', className: 'text-right', render: (r) => <span class="tabular-nums">{money(r.amount)}</span> },
  { key: 'term', header: '期限' },
  { key: 'rate', header: '利率', render: (r) => `${r.rate}%` },
  { key: 'template', header: '合同模板', render: (r) => <span class="font-mono text-xs">{r.template}</span> },
  { key: 'status', header: '签署状态', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'signedAt', header: '签署时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.signedAt}</span> },
  {
    key: 'actions',
    header: '操作',
    className: 'text-right',
    render: () => (
      <Button variant="link" size="sm" class="h-auto p-0">
        查看合同
      </Button>
    ),
  },
]

const templateCols: Column<T>[] = [
  { key: 'id', header: '模板编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'name', header: '模板名称', render: (r) => <span class="font-medium">{r.name}</span> },
  { key: 'products', header: '适用产品' },
  { key: 'version', header: '版本' },
  { key: 'review', header: '法务审核', render: (r) => <StatusBadge status={r.review} /> },
  { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'updatedAt', header: '更新时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.updatedAt}</span> },
  {
    key: 'actions',
    header: '操作',
    className: 'text-right',
    render: () => (
      <div class="flex justify-end gap-3">
        <Button variant="link" size="sm" class="h-auto p-0">
          编辑
        </Button>
        <Button variant="link" size="sm" class="h-auto p-0">
          版本记录
        </Button>
      </div>
    ),
  },
]

const signLogs = contracts
  .filter((c) => c.status === '已签署')
  .map((c, i) => ({ id: `SG${c.id.slice(1)}`, contractId: c.id, userId: c.userId, method: '电子签名 + 短信验证码', ip: `112.${20 + i}.${(i * 37) % 255}.${(i * 13) % 250}`, time: c.signedAt, status: '签署成功' }))

type S = (typeof signLogs)[number]

const signCols: Column<S>[] = [
  { key: 'id', header: '签署流水', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'contractId', header: '合同编号', render: (r) => <span class="font-mono text-xs">{r.contractId}</span> },
  { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
  { key: 'method', header: '签署方式' },
  { key: 'ip', header: '签署 IP', render: (r) => <span class="font-mono text-xs">{r.ip}</span> },
  { key: 'time', header: '签署时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.time}</span> },
  { key: 'status', header: '结果', render: (r) => <StatusBadge status={r.status} /> },
]

export const ContractsModule = defineComponent({
  name: "ContractsModule",
  inheritAttrs: false,
  setup() {
    return () => {
      return (
        <Tabs defaultValue="list">
          <TabsList>
            <TabsTrigger value="list">合同列表</TabsTrigger>
            <TabsTrigger value="templates">合同模板</TabsTrigger>
            <TabsTrigger value="logs">签署记录</TabsTrigger>
          </TabsList>
          <TabsContent value="list">
            <DataTable columns={contractCols} data={contracts} rowKey="id" exportName="合同列表" searchKeys={['id', 'applicationId', 'userId']} filters={[{ key: 'status', label: '状态', options: ['待签署', '已签署'] }]} />
          </TabsContent>
          <TabsContent value="templates">
            <DataTable columns={templateCols} data={contractTemplates} rowKey="id" />
          </TabsContent>
          <TabsContent value="logs">
            <DataTable columns={signCols} data={signLogs} rowKey="id" exportName="签署记录" searchKeys={['contractId', 'userId']} />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
