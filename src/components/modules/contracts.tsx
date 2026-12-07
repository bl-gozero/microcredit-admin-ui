import { defineComponent, ref } from 'vue'
import { RecordPreview, TemplateBodyEditor } from './record-dialogs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ActionDialog } from '@/components/admin/action-dialog'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { InfoGrid, StatusBadge } from '@/components/admin/shared'
import { apiData } from '@/lib/admin-auth'
import { contracts, contractTemplates, recordData, refreshAfterWrite, runRecordAction } from '@/lib/page-data'
import { money } from '@/lib/format'

type C = (typeof contracts)[number]
type T = (typeof contractTemplates)[number]

const ContractTemplateCreate = defineComponent({
  setup() {
    const empty = () => ({title:'', content:''})
    const draft = ref(empty())
    async function save(reason:string) {
      const {title,content} = draft.value
      if (!title.trim() || !content.trim()) throw new Error('请填写模板名称和正文')
      await apiData('contract-templates','POST',{title:title.trim(),status:'draft',data:{content:content.trim()},reason})
      await refreshAfterWrite('contract-templates')
    }
    return ()=><ActionDialog trigger={<Button onClick={()=>{draft.value=empty()}}>新增模板</Button>}
      title="新增合同模板" description="保存为 v1 草稿。" requireReason confirmLabel="保存草稿" onConfirm={save}>
      <div class="grid gap-3">
        <div class="grid gap-1.5"><Label for="contract-template-title">模板名称</Label>
          <Input id="contract-template-title" maxlength={160} value={draft.value.title} onValueChange={(v:string)=>{draft.value.title=v}} /></div>
        <div class="grid gap-1.5"><Label for="contract-template-content">模板正文</Label>
          <Textarea id="contract-template-content" rows={7} maxlength={20000} value={draft.value.content} onValueChange={(v:string)=>{draft.value.content=v}} /></div>
      </div>
    </ActionDialog>
  },
})

function ContractDetail({row}: {row:C}) {
  const record = recordData('contracts',row.id)
  const snapshot = record?.data
  const signed = row.status==='已签署'
  const version = typeof snapshot?.templateVersion==='string' ? snapshot.templateVersion.trim() : ''
  const content = typeof snapshot?.content==='string' ? snapshot.content.trim() : ''
  const fee = (value:unknown) => typeof value==='number' ? money(value/100) : '—'
  const sections = [
    { title:'关联信息',items:[
      {label:'申请编号',value:row.applicationId},
      {label:'用户编号',value:row.userId},
    ]},
    { title:'借款条款',items:[
      {label:'借款期限',value:row.term},
      {label:'利率',value:Number.isFinite(row.rate)?row.rate+'%':'—'},
      {label:'产品名称',value:typeof snapshot?.productName==='string'?snapshot.productName:'—'},
      {label:'实际到账金额',value:fee(snapshot?.netMinor)},
    ]},
    { title:'费用明细',items:[
      {label:'利息',value:fee(snapshot?.interestMinor)},
      {label:'服务费',value:fee(snapshot?.serviceMinor)},
      {label:'审计费',value:fee(snapshot?.auditMinor)},
    ]},
  ]
  return <Dialog>
    <DialogTrigger render={<Button variant="link" size="sm" class="h-auto p-0"/>}>查看合同</DialogTrigger>
    <DialogContent class="min-w-0 max-w-3xl gap-5 overflow-x-hidden sm:p-6">
      <DialogHeader>
        <div class="flex flex-wrap items-center gap-2">
          <DialogTitle class="text-lg font-semibold">合同详情</DialogTitle>
          <StatusBadge status={row.status}/>
        </div>
        <DialogDescription>合同编号 <span class="break-all font-mono">{row.id}</span></DialogDescription>
      </DialogHeader>
      <div class="rounded-xl border bg-muted/40 p-4">
        <p class="text-sm text-muted-foreground">借款金额</p>
        <p class="mt-1 text-2xl font-semibold tabular-nums">{money(row.amount)}
          {record?.currency&&<span class="ml-2 text-sm font-normal text-muted-foreground">{record.currency}</span>}
        </p>
      </div>
      <div class="grid min-w-0 gap-3 sm:grid-cols-2">
        {sections.map(section=><section key={section.title} class="min-w-0 space-y-3 rounded-lg border p-4">
          <h3 class="text-sm font-semibold">{section.title}</h3>
          <InfoGrid items={section.items}/>
        </section>)}
        <section class="min-w-0 space-y-3 rounded-lg border p-4">
          <h3 class="text-sm font-semibold">签署信息</h3>
          <InfoGrid items={[
            {label:'签署状态',value:<StatusBadge status={row.status}/>},
            {label:'签署时间',value:row.signedAt},
            {label:'签署方式',value:signed?'模拟签署':'—'},
          ]}/>
        </section>
      </div>
      <section class="min-w-0 space-y-3 rounded-lg border p-4">
        <h3 class="text-sm font-semibold">模板与正文</h3>
        <InfoGrid items={[
          {label:'合同模板',value:row.template&&row.template!=='—'?row.template:'未关联模板'},
          {label:'模板版本',value:version||'未记录模板版本'},
        ]}/>
        {content
          ? <div aria-label="合同正文" tabindex={0} class="max-h-64 overflow-y-auto whitespace-pre-wrap break-all rounded-md bg-muted/40 p-3 text-sm leading-relaxed">{content}</div>
          : <p class="text-sm text-muted-foreground">该合同暂无已保存的正文。</p>}
      </section>
    </DialogContent>
  </Dialog>
}

const contractCols: Column<C>[] = [
  { key: 'id', header: '合同编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'applicationId', header: '申请编号', render: (r) => <span class="font-mono text-xs">{r.applicationId}</span> },
  { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
  { key: 'userPhone', header: '手机号' },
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
    render: (r) => <ContractDetail row={r} />,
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
    render: (r) => (
      <div class="flex justify-end gap-3">
        <TemplateBodyEditor resource="contract-templates" code={r.id} title="编辑合同模板" />
        {r.status!=='已启用'&&<ActionDialog trigger={<Button variant="link" size="sm" class="h-auto p-0">启用</Button>}
          title={'启用合同模板「'+r.name+'」'} requireReason onConfirm={(reason:string)=>runRecordAction('contract-templates',r.id,'activate',reason)} />}
        <RecordPreview label="版本记录" title={r.name} value={JSON.stringify(recordData('contract-templates',r.id)?.data.history??[],null,2)} />
        <ActionDialog trigger={<Button variant="link" size="sm" class="h-auto p-0 text-destructive">删除</Button>}
          title={`删除合同模板「${r.name}」`} description="产品引用期间须先换绑。归档后已有合同和历史版本仍会保留。"
          requireReason destructive confirmLabel="确认删除" onConfirm={(reason:string)=>runRecordAction('contract-templates',r.id,'archive',reason)} />
      </div>
    ),
  },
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
          </TabsList>
          <TabsContent value="list">
            <DataTable columns={contractCols} data={contracts} rowKey="id" exportName="合同列表" userSearchResource="contracts" numericSearchKey="id" exactSearchKeys={['applicationId']} searchPlaceholder="合同编号 / 申请编号" filters={[{ key: 'status', label: '状态', options: ['待签署', '已签署'] }]} />
          </TabsContent>
          <TabsContent value="templates">
            <DataTable columns={templateCols} data={contractTemplates} rowKey="id" numericSearchKey="id" searchKeys={['name']} toolbar={<ContractTemplateCreate />} />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
