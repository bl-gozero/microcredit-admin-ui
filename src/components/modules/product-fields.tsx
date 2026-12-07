import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { defineComponent, ref, watch } from 'vue'
import { apiData } from '@/lib/admin-auth'
import { Button } from '@/components/ui/button'

export const productOptions = {
  repayment: ['到期一次性还款'],
}

export function validProductDays(value:string) {
  return /^\d+$/.test(value) && Number(value)>=1 && Number(value)<=365
}

export function ProductOption({id,label,value,options,optional,disabled,onChange}:{
  id:string; label:string; value:string; options:readonly string[]; optional?:boolean; disabled:boolean; onChange:(value:string)=>void
}) {
  const values = value&&!options.includes(value)?[...options,value]:options
  return <div class="grid gap-1.5">
    <Label for={id}>{label}</Label>
    <select id={id} value={value} disabled={disabled} class="h-9 rounded-md border bg-background px-2 text-sm"
      onChange={e=>onChange((e.target as HTMLSelectElement).value)}>
      {optional&&<option value="">不限国家／地区</option>}
      {values.map(option=><option key={option} value={option}>{option}</option>)}
    </select>
  </div>
}

export function ProductDays({id,value,disabled,onChange}:{id:string;value:string;disabled:boolean;onChange:(value:string)=>void}) {
  return <div class="grid gap-1.5">
    <Label for={id}>借款期限</Label>
    <div class="flex items-center gap-2">
      <Input id={id} type="number" min={1} max={365} step={1} value={value} disabled={disabled} onValueChange={onChange}/>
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
