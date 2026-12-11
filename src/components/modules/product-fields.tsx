import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { defineComponent, ref, watch } from 'vue'
import { apiData } from '@/lib/admin-auth'
import { Button } from '@/components/ui/button'

export const equalPrincipal = '等额本金分期'
const customSchedule = '自定义计划'
const uniformSchedule = '等额本金'
export type ScheduleRow = { interval:string; percent:string }
export const newScheduleRow = ():ScheduleRow=>({interval:'',percent:''})
export const productOptions = {
  repayment: ['到期一次性还款',equalPrincipal],
}

export function productRepayment(repayment:string, term:string, count:string, interval:string, schedule:ScheduleRow[]|null) {
  if(repayment!==equalPrincipal) return validProductDays(term)?{repayment,termDays:Number(term),installmentCount:0,installmentIntervalDays:0,installmentSchedule:[]}:null
  if(schedule) {
    if(schedule.length<2 || schedule.some(row=>!validProductDays(row.interval)||!/^\d+(?:\.\d{1,2})?$/.test(row.percent)||Number(row.percent)<=0||Number(row.percent)>100)) return null
    const installmentSchedule=schedule.map(row=>({intervalDays:Number(row.interval),principalBps:Math.round(Number(row.percent)*100)}))
    const termDays=installmentSchedule.reduce((total,row)=>total+row.intervalDays,0)
    const totalBps=installmentSchedule.reduce((total,row)=>total+row.principalBps,0)
    return termDays<=365 && totalBps===10000
      ?{repayment,termDays,installmentCount:schedule.length,installmentIntervalDays:0,installmentSchedule}:null
  }
  const termDays=Number(count)*Number(interval)
  return validProductDays(count)&&Number(count)>=2&&validProductDays(interval)&&termDays<=365
    ?{repayment,termDays,installmentCount:Number(count),installmentIntervalDays:Number(interval),installmentSchedule:[]}:null
}

export function scheduleFromProduct(value:unknown):ScheduleRow[]|null {
  if(!Array.isArray(value)||!value.length) return null
  return value.map(row=>({interval:String(row.intervalDays),percent:String(row.principalBps/100)}))
}

export function ProductRepaymentFields({id,repayment,term,count,interval,schedule,disabled,onTerm,onCount,onInterval,onSchedule}:{
  id:string;repayment:string;term:string;count:string;interval:string;disabled:boolean
  schedule:ScheduleRow[]|null
  onTerm:(value:string)=>void;onCount:(value:string)=>void;onInterval:(value:string)=>void;onSchedule:(schedule:ScheduleRow[]|null)=>void
}) {
  if(repayment!==equalPrincipal) return <ProductDays id={id+'-term'} value={term} disabled={disabled} onValueChange={onTerm}/>
  const config=productRepayment(repayment,term,count,interval,schedule)
  const days=schedule ? schedule.reduce((sum,row)=>sum+Number(row.interval),0) : Number(count)*Number(interval)
  function updateRow(index:number, key:keyof ScheduleRow, value:string) {
    onSchedule(schedule?.map((row,i)=>i===index?{...row,[key]:value}:row)??null)
  }
  return <>
    <ProductOption id={id+'-algorithm'} label="本金分摊方式" value={schedule?customSchedule:uniformSchedule}
      options={[uniformSchedule,customSchedule]} disabled={disabled}
      onValueChange={value=>onSchedule(value===customSchedule?[newScheduleRow(),newScheduleRow()]:null)}/>
    {schedule?<div class="grid gap-2 sm:col-span-2">
      {schedule.map((row,index)=><div key={index} class="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
        <div class="grid gap-1.5"><Label for={id+'-days-'+index}>第 {index+1} 期间隔（天）</Label>
          <Input id={id+'-days-'+index} type="number" min={1} max={365} step={1} value={row.interval} disabled={disabled} onValueChange={(value:string)=>updateRow(index,'interval',value)}/></div>
        <div class="grid gap-1.5"><Label for={id+'-percent-'+index}>本金比例（%）</Label>
          <Input id={id+'-percent-'+index} inputmode="decimal" value={row.percent} disabled={disabled} onValueChange={(value:string)=>updateRow(index,'percent',value)}/></div>
        <Button nativeType="button" variant="outline" disabled={disabled||schedule.length<=2} aria-label={'删除第 '+(index+1)+' 期'}
          onClick={()=>onSchedule(schedule.filter((_,i)=>i!==index))}>删除</Button>
      </div>)}
      <Button nativeType="button" variant="outline" class="justify-self-start" disabled={disabled||schedule.length>=365}
        onClick={()=>onSchedule([...schedule,newScheduleRow()])}>添加一期</Button>
      <p class="text-sm text-muted-foreground">每期填写距上一期到期的天数，首期从放款日起算。本金比例合计须为 100%。</p>
    </div>:<>
    <div class="grid gap-1.5"><Label for={id+'-count'}>分期期数</Label>
      <Input id={id+'-count'} type="number" min={2} max={365} value={count} disabled={disabled} onValueChange={onCount}/></div>
    <div class="grid gap-1.5"><Label for={id+'-interval'}>每期间隔（天）</Label>
      <Input id={id+'-interval'} type="number" min={1} max={365} value={interval} disabled={disabled} onValueChange={onInterval}/></div>
    </>}
    <p class="text-sm text-muted-foreground sm:col-span-2">借款期限 {config?.termDays || (Number.isInteger(days)&&days>0?days:'—')} 天</p>
  </>
}

export function validProductDays(value:string) {
  return /^\d+$/.test(value) && Number(value)>=1 && Number(value)<=365
}

export function ProductOption({id,label,value,options,disabled,onValueChange}:{
  id:string; label:string; value:string; options:readonly string[]; disabled:boolean; onValueChange:(value:string)=>void
}) {
  const values = value&&!options.includes(value)?[...options,value]:options
  return <div class="grid gap-1.5">
    <Label for={id}>{label}</Label>
    <select id={id} value={value} disabled={disabled} class="h-9 rounded-md border bg-background px-2 text-sm"
      onChange={e=>onValueChange((e.target as HTMLSelectElement).value)}>
      {values.map(option=><option key={option} value={option}>{option===equalPrincipal?'每期还款':option}</option>)}
    </select>
  </div>
}

export function ProductDays({id,value,disabled,onValueChange}:{id:string;value:string;disabled:boolean;onValueChange:(value:string)=>void}) {
  return <div class="grid gap-1.5">
    <Label for={id}>借款期限</Label>
    <div class="flex items-center gap-2">
      <Input id={id} type="number" min={1} max={365} step={1} value={value} disabled={disabled} onValueChange={onValueChange}/>
      <span class="text-sm text-muted-foreground">天</span>
    </div>
  </div>
}

type RegionOption = { code:string; name:string; active:boolean }

export const ProductContract = defineComponent({
  props: { id:{type:String,required:true}, value:{type:String,required:true}, open:Boolean, disabled:Boolean },
  emits: {change:(_:string)=>true},
  setup(props,{emit}) {
    const options=ref<{id:number;name:string;version:string}[]>([])
    const loading=ref(false)
    const error=ref('')
    let sequence=0
    async function load() {
      const request=++sequence
      loading.value=true
      error.value=''
      try {
        const result=await apiData<{items:typeof options.value}>('products/contract-options')
        if(request===sequence)options.value=result.items
      } catch(e) {
        if(request===sequence)error.value=e instanceof Error?e.message:'加载合同模板失败'
      } finally {
        if(request===sequence)loading.value=false
      }
    }
    watch(()=>props.open,open=>{
      if(open)void load()
      else{sequence++;options.value=[];error.value='';loading.value=false}
    },{immediate:true})
    return ()=><div class="grid gap-1.5">
      <Label for={props.id}>合同模板（必填）</Label>
      <select id={props.id} value={props.value} required disabled={props.disabled||loading.value||!!error.value}
        class="h-9 rounded-md border bg-background px-2 text-sm"
        onChange={event=>emit('change',(event.target as HTMLSelectElement).value)}>
        <option value="">请选择已启用的合同模板</option>
        {props.value&&!options.value.some(option=>String(option.id)===props.value)&&<option value={props.value} disabled>原模板不可用，请重新选择</option>}
        {options.value.map(option=><option key={option.id} value={String(option.id)}>{option.name} · {option.version}</option>)}
      </select>
      {loading.value&&<p role="status" class="text-sm text-muted-foreground">正在加载合同模板</p>}
      {!loading.value&&!error.value&&!options.value.length&&<p class="text-sm text-muted-foreground">暂无可用模板，请在合同管理启用模板。</p>}
      {error.value&&<div class="flex items-center gap-2"><p role="alert" class="text-sm text-destructive">{error.value}</p>
        <Button nativeType="button" variant="outline" size="sm" disabled={props.disabled} onClick={load}>重试</Button></div>}
    </div>
  },
})

export const ProductRegion = defineComponent({
  props: {
    id:{type:String,required:true}, value:{type:String,required:true},
    open:Boolean, disabled:Boolean,
  },
  emits:{change:(_:string)=>true},
  setup(props,{emit}) {
    const options=ref<RegionOption[]>([])
    const loading=ref(false)
    const error=ref('')
    let request=0
    async function load() {
      const sequence=++request
      loading.value=true
      error.value=''
      try {
        const result=await apiData<{items:RegionOption[]}>('products/region-options')
        if(sequence===request)options.value=result.items
      } catch(e) {
        if(sequence===request)error.value=e instanceof Error?e.message:'加载地区失败'
      } finally {
        if(sequence===request)loading.value=false
      }
    }
    watch(()=>props.open,open=>{
      if(open){void load();return}
      request++
      options.value=[]
      error.value=''
      loading.value=false
    },{immediate:true})
    return ()=>{
      const current=options.value.find(option=>option.code===props.value)
      return <div class="grid gap-1.5">
        <Label for={props.id}>适用国家／地区</Label>
        <select id={props.id} value={props.value} disabled={props.disabled||loading.value||!!error.value}
          class="h-9 rounded-md border bg-background px-2 text-sm"
          onChange={event=>emit('change',(event.target as HTMLSelectElement).value)}>
          <option value="">不限国家／地区</option>
          {props.value&&!current?.active&&<option value={props.value} disabled>{current?current.name+'（已停用）':props.value}</option>}
          {options.value.filter(option=>option.active).map(option=><option key={option.code} value={option.code}>{option.name}</option>)}
        </select>
        {loading.value&&<p role="status" class="text-sm text-muted-foreground">正在加载地区</p>}
        {error.value&&<div class="flex items-center gap-2">
          <p role="alert" class="text-sm text-destructive">{error.value}</p>
          <Button nativeType="button" variant="outline" size="sm" disabled={props.disabled} onClick={load}>重试</Button>
        </div>}
      </div>
    }
  },
})
