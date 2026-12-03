import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { COUNTRIES } from '@/lib/page-data'

export const productOptions = {
  type: ['现金贷', '活动产品'],
  repayment: ['到期一次性还款'],
  region: COUNTRIES,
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
