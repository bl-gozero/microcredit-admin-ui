import { defineComponent, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { currencyDigits, loadProduct, saveProductProfile } from '@/lib/page-data'
import { ProductContract, ProductOption, ProductRegion, ProductRepaymentFields, productOptions, productRepayment, scheduleFromProduct, type ScheduleRow } from './product-fields'

const fields = [
  ['name','产品名称',160], ['min','最低借款金额',20],
  ['max','最高借款金额',20], ['sort','展示排序',10],
] as const

export const ProductEditDialog = defineComponent({
  props: { code: { type: String, required: true } },
  emits: { close: () => true },
  setup(props,{emit}) {
    const form=ref({name:'',min:'',max:'',sort:'0',region:'',description:'',termDays:'7',repayment:'到期一次性还款',contractTemplateId:'',installmentCount:'',installmentIntervalDays:''})
    const digits=ref(2)
    const schedule=ref<ScheduleRow[]|null>(null)
    const id=ref(0)
    const loading=ref(false)
    const saving=ref(false)
    const error=ref('')
    let sequence=0

    async function load(code:string) {
      const request=++sequence
      error.value=''
      id.value=0
      loading.value=!!code
      if(!code)return
      try {
        const row=await loadProduct(code)
        if(request!==sequence)return
        const values=row.data
        schedule.value=scheduleFromProduct(values.installmentSchedule)
        digits.value=currencyDigits(String(values.currency??''))
        const amount=(value:unknown)=>typeof value==='number'?(value/10**digits.value).toFixed(digits.value):''
        form.value={
          name:row.title,min:amount(values.min),max:amount(values.max),
          sort:String(values.sort??0),region:String(values.region??''),description:String(values.description??''),
          termDays:String(values.termDays??7),repayment:String(values.repayment||'到期一次性还款'),
          contractTemplateId:String(values.contractTemplateId??''),
          installmentCount:String(values.installmentCount||''),installmentIntervalDays:String(values.installmentIntervalDays||''),
        }
        id.value=row.id
      } catch(e) {
        if(request===sequence)error.value=e instanceof Error?e.message:'无法加载产品'
      } finally { if(request===sequence)loading.value=false }
    }

    watch(()=>props.code,code=>{void load(code)},{immediate:true})

    async function save(event:Event) {
      event.preventDefault()
      if(!id.value||saving.value)return
      const input=Object.fromEntries(Object.entries(form.value).map(([key,value])=>[key,value.trim()]))
      const {name,min,max,sort}=input
      if(!input.contractTemplateId){error.value='请选择合同模板';return}
      const isAmount=(value:string)=>/^\d+(?:\.\d+)?$/.test(value)&&Number(value)>0&&
        (value.split('.')[1]?.length??0)<=digits.value
      if(!name){error.value='请填写产品名称';return}
      if(!isAmount(min)||!isAmount(max)||Number(min)>Number(max)){
        error.value=`请输入有效金额（最多 ${digits.value} 位小数），最低金额不能高于最高金额`;return
      }
      if(!/^\d+$/.test(sort)||Number(sort)>2147483647){error.value='排序须为非负整数';return}
      const config=productRepayment(input.repayment,input.termDays,input.installmentCount,input.installmentIntervalDays,schedule.value)
      if(!config){error.value='请检查还款配置。总期限须为 1–365 天，自定义计划的本金比例须合计 100%。';return}
      saving.value=true
      error.value=''
      try {
        await saveProductProfile(id.value,{...input,...config,region:form.value.region,sort:Number(sort),contractTemplateId:Number(input.contractTemplateId)})
        emit('close')
      } catch(e) { error.value=e instanceof Error?e.message:'保存失败，请重试' }
      finally {saving.value=false}
    }

    return ()=><Dialog open={!!props.code} onOpenChange={(open:boolean)=>{if(!open&&!saving.value)emit('close')}}>
      <DialogContent class="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>编辑贷款产品</DialogTitle>
          <DialogDescription>更新产品基本资料。费用规则在「费用规则配置」中管理。</DialogDescription>
        </DialogHeader>
        {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
        {loading.value?<p role="status">正在加载产品资料</p>:id.value?<form class="flex flex-col gap-4" onSubmit={save}>
          <div class="grid gap-3 sm:grid-cols-2">
            {fields.map(([key,label,maxlength])=><div key={key} class="flex flex-col gap-1.5">
              <Label for={'edit-product-'+key}>{label}</Label>
              <Input id={'edit-product-'+key} value={form.value[key]} maxlength={maxlength} disabled={saving.value}
                inputmode={key==='min'||key==='max'?'decimal':key==='sort'?'numeric':undefined}
                onValueChange={(value:string)=>{form.value[key]=value}} />
            </div>)}
            <div class="grid gap-1.5"><Label for="edit-product-type">产品类型</Label><Input id="edit-product-type" value="现金贷" readonly /></div>
            <ProductOption id="edit-product-repayment" label="还款方式" value={form.value.repayment} options={productOptions.repayment} disabled={saving.value} onValueChange={v=>{form.value.repayment=v}} />
            <ProductRepaymentFields id="edit-product" repayment={form.value.repayment} term={form.value.termDays}
              count={form.value.installmentCount} interval={form.value.installmentIntervalDays} schedule={schedule.value} onSchedule={v=>{schedule.value=v}} disabled={saving.value}
              onTerm={v=>{form.value.termDays=v}} onCount={v=>{form.value.installmentCount=v}} onInterval={v=>{form.value.installmentIntervalDays=v}} />
            <ProductRegion id="edit-product-region" open={!!props.code} value={form.value.region} disabled={saving.value} onChange={(v:string)=>{form.value.region=v}} />
            <ProductContract id="edit-product-contract" open={!!props.code} value={form.value.contractTemplateId} disabled={saving.value} onChange={(v:string)=>{form.value.contractTemplateId=v}} />
          </div>
          <div class="flex flex-col gap-1.5">
            <Label for="edit-product-description">产品描述 / 申请条件</Label>
            <Textarea id="edit-product-description" value={form.value.description} maxlength={2000} disabled={saving.value}
              onValueChange={(value:string)=>{form.value.description=value}} />
          </div>
          <DialogFooter>
            <Button nativeType="button" variant="outline" disabled={saving.value} onClick={()=>emit('close')}>取消</Button>
            <Button nativeType="submit" disabled={saving.value}>{saving.value?'正在保存':'保存修改'}</Button>
          </DialogFooter>
        </form>:<DialogFooter>
          <Button variant="outline" onClick={()=>emit('close')}>关闭</Button>
          <Button onClick={()=>load(props.code)}>重试加载</Button>
        </DialogFooter>}
      </DialogContent>
    </Dialog>
  },
})
