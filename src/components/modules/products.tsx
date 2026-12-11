import { canOperatePage } from '@/lib/admin-auth'
import { defineComponent, ref, shallowRef } from 'vue'
import { apiData } from '@/lib/admin-auth'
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
import { ProductEditDialog } from '@/components/modules/product-edit-dialog'
import { products, refreshAfterWrite, updateRecordStatus } from '@/lib/page-data'
import { money } from '@/lib/format'
import { ProductContract, ProductOption, ProductRegion, ProductRepaymentFields, productOptions, productRepayment, type ScheduleRow } from './product-fields'

type P = (typeof products)[number]

const ProductDialog = defineComponent({
  name: "ProductDialog",
  inheritAttrs: false,
  setup() {
    const open=ref(false)
    const form=ref<Record<string,string>>({})
    const schedule=ref<ScheduleRow[]|null>(null)
    const saving=ref(false)
    const error=ref('')
    function setOpen(value:boolean) {
      if(saving.value)return
      open.value=value
      if(!value){form.value={};schedule.value=null;error.value=''}
    }
    async function save(status:'draft'|'pending') {
      if(saving.value)return
      const {name='',min='',max='',term='7',sort='',repayment='到期一次性还款',region='',description='',contractTemplateId=''}=form.value
      const config=productRepayment(repayment,term,form.value.installmentCount??'',form.value.installmentIntervalDays??'',schedule.value)
      if(!contractTemplateId){error.value='请选择合同模板';return}
      const amount=/^\d+(\.\d{1,2})?$/
      if(!name.trim()||!amount.test(min)||!amount.test(max)||Number(min)<=0||Number(max)<Number(min)||
        !config||(sort&&!/^\d+$/.test(sort))){
        error.value='请检查名称、金额和还款配置。总期限须为 1–365 天，自定义计划的本金比例须合计 100%。'
        return
      }
      saving.value=true
      error.value=''
      try {
        await apiData('products','POST',{title:name.trim(),status,data:{
          currency:'USD',min:Math.round(Number(min)*100),max:Math.round(Number(max)*100),overdueBps:500,
          interestBps:500,serviceBps:300,auditBps:200,penaltyDaily:200,penaltyCap:1000,
          sort:Number(sort),...config,region,description:description.trim(),
          contractTemplateId:Number(contractTemplateId),
        }})
      } catch(e) {
        error.value=e instanceof Error?e.message:'产品保存失败'
        return
      } finally {saving.value=false}
      setOpen(false)
      await refreshAfterWrite('products')
    }
    return () => {
      const fields = [
        { id: 'name', label: '产品名称', placeholder: '如：7天极速贷' },
        { id: 'min', label: '最低借款金额', placeholder: '500', type: 'number' },
        { id: 'max', label: '最高借款金额', placeholder: '6000', type: 'number' },
        { id: 'sort', label: '展示排序', placeholder: '1', type: 'number' },
      ]
      return (
        <Dialog open={open.value} onOpenChange={setOpen}>
          <DialogTrigger render={<Button />}>
            <Plus data-icon="inline-start" /> 新建产品
          </DialogTrigger>
          <DialogContent class="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>新建贷款产品</DialogTitle>
              <DialogDescription>保存后为草稿状态，需提交审核后方可上线。费用规则请在「费用规则配置」中设置。</DialogDescription>
            </DialogHeader>
            {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
            <div class="grid gap-3 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.id} class="flex flex-col gap-1.5">
                  <Label for={`p-${f.id}`}>{f.label}</Label>
                  <Input id={`p-${f.id}`} placeholder={f.placeholder} type={f.type ?? 'text'} value={form.value[f.id]??''}
                    disabled={saving.value} onValueChange={(value:string)=>{form.value[f.id]=value}} />
                </div>
              ))}
              <div class="grid gap-1.5"><Label for="p-type">产品类型</Label><Input id="p-type" value="现金贷" readonly /></div>
              <ProductOption id="p-repayment" label="还款方式" value={form.value.repayment??'到期一次性还款'} options={productOptions.repayment} disabled={saving.value} onValueChange={v=>{form.value.repayment=v}} />
              <ProductRepaymentFields id="p" repayment={form.value.repayment??'到期一次性还款'} term={form.value.term??'7'}
                count={form.value.installmentCount??''} interval={form.value.installmentIntervalDays??''} schedule={schedule.value} onSchedule={v=>{schedule.value=v}} disabled={saving.value}
                onTerm={v=>{form.value.term=v}} onCount={v=>{form.value.installmentCount=v}} onInterval={v=>{form.value.installmentIntervalDays=v}} />
              <ProductRegion id="p-region" open={open.value} value={form.value.region??''} disabled={saving.value} onChange={(v:string)=>{form.value.region=v}} />
              <ProductContract id="p-contract" open={open.value} value={form.value.contractTemplateId??''} disabled={saving.value} onChange={(v:string)=>{form.value.contractTemplateId=v}} />
              <div class="flex flex-col gap-1.5 sm:col-span-2">
                <Label for="p-desc">产品描述 / 申请条件</Label>
                <Textarea id="p-desc" value={form.value.description??''} onValueChange={(value:string)=>{form.value.description=value}} />
              </div>
            </div>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>取消</DialogClose>
              <Button variant="secondary" disabled={saving.value} onClick={()=>save('draft')}>保存草稿</Button>
              <Button disabled={saving.value} onClick={()=>save('pending')}>提交审核</Button>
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
    const selected = shallowRef('')

    return () => {
      const rows = products
      const setStatus = async (id:string,status:string,reason:string) => {
        await updateRecordStatus('products',id,status==='已上线'?'active':status==='待审核'?'pending':'disabled',reason.trim()||status)
      }

      const columns: Column<P>[] = [
        { key: 'id', header: '产品编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'name', header: '产品名称', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'type', header: '产品类型' },
        { key: 'range', header: '借款金额范围', render: (r) => <span class="tabular-nums">{`${money(r.min)} – ${money(r.max)}`}</span> },
        { key: 'term', header: '借款期限' },
        { key: 'rate', header: '利率', render: (r) => `${r.rate}%` },
        { key: 'repayment', header: '还款方式' },
        { key: 'contractTemplate', header: '合同模板', render: (r) => r.contractTemplate || <StatusBadge status="待关联合同" /> },
        { key: 'status', header: '产品状态', render: (r) => <StatusBadge status={r.status} /> },
        { key: 'createdAt', header: '创建时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.createdAt}</span> },
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) => (
            <div class="flex justify-end gap-3">
              <Button disabled={!canOperatePage()} variant="link" size="sm" class="h-auto p-0" onClick={()=>{selected.value=r.id}}>
                编辑
              </Button>
              {r.status === '已上线' ? (
                <ActionDialog
                  trigger={<Button variant="link" size="sm" class="h-auto p-0 text-destructive">下线</Button>}
                  title={`下线产品「${r.name}」`}
                  description="下线后用户将无法申请该产品，已放款借款不受影响。"

                  destructive
                  confirmLabel="确认下线"
                  onConfirm={(reason:string) => setStatus(r.id, '已下线',reason)}
                />
              ) : r.status === '待审核' ? (
                <ActionDialog
                  trigger={<Button variant="link" size="sm" class="h-auto p-0">审核上线</Button>}
                  title={`审核并上线「${r.name}」`}
                  onConfirm={(reason:string) => setStatus(r.id, '已上线',reason)}
                />
              ) : (
                <ActionDialog
                  trigger={<Button variant="link" size="sm" class="h-auto p-0">提交审核</Button>}
                  title={`提交审核「${r.name}」`}
                  onConfirm={(reason:string) => setStatus(r.id, '待审核',reason)}
                />
              )}
            </div>
          ),
        },
      ]

      return (
        <Tabs defaultValue="list">
          <ProductEditDialog code={selected.value} onClose={()=>{selected.value=''}} />
          <div class="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="list">产品列表</TabsTrigger>
              <TabsTrigger value="fees">费用规则配置</TabsTrigger>
            </TabsList>
            {canOperatePage()&&<ProductDialog />}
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
