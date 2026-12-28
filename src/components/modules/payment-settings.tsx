import { defineComponent, onMounted, ref } from 'vue'
import { ElMessage, ElOption, ElSelect } from 'element-plus'
import { apiData, canOperatePage } from '@/lib/admin-auth'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const names = ['JAZZCASH','EASYPAISA','BANK']
const directions = ['Collection','Payout'] as const
type Route = { Enabled:boolean; FeeBPS:number }
type Channel = {
 ID:number; Name:string; Active:boolean; Configured:boolean
 Methods:Record<string,Record<typeof directions[number],Route>>
}
const field = 'w-full rounded-md border bg-background px-3 py-2 text-sm'
export default defineComponent({
 setup(){
  const items=ref<Channel[]>([]), draft=ref<Channel>(), busy=ref(false), error=ref('')
  const writable=()=>canOperatePage('/payment-settings')
  async function load(id?:number){
   busy.value=true
   error.value=''
   try{
    const result=await apiData<{items:Channel[]}>('payment-settings')
    items.value=result.items
    select(result.items.find(p=>p.Active)??result.items.find(p=>p.ID===id)??result.items[0])
   }catch(e){error.value=(e as Error).message}finally{busy.value=false}
  }
  function select(item?:Channel){draft.value=item?JSON.parse(JSON.stringify(item)):undefined}
  async function save(p:Channel){
   if(!writable()||busy.value||!window.confirm(p.Active?'保存并启用该配置？其他服务商将停用，已创建的订单保留原配置。':'保存为停用状态？若停用当前服务商，新交易将暂停。'))return
   busy.value=true
   try{
    await apiData('payment-settings','PUT',{ID:p.ID,Active:p.Active,Methods:p.Methods})
    ElMessage.success('支付配置已保存')
    draft.value=undefined
    await load(p.ID)
   }catch(e){ElMessage.error((e as Error).message)}finally{busy.value=false}
  }
  onMounted(()=>load())
  return ()=>{
   const p=draft.value
   return <Card>
    <CardHeader><CardTitle>支付服务商</CardTitle></CardHeader>
    <CardContent class="space-y-5 text-sm">
     <div class="flex items-center gap-2">
      <ElSelect aria-label="支付服务商" placeholder="请选择支付服务商" class="min-w-0 max-w-sm"
       modelValue={p?.ID} disabled={busy.value||!items.value.length}
       onChange={(id:number)=>select(items.value.find(item=>item.ID===id))}>
       {items.value.map(item=><ElOption key={item.ID} value={item.ID}
        label={item.Name+' · '+(item.Active?'启用':'停用')}/>)}
      </ElSelect>
      <Button variant="ghost" disabled={busy.value} onClick={()=>load()}>刷新</Button>
     </div>
     {error.value&&<p role="alert" class="text-destructive">{error.value}</p>}
     {!p&&!busy.value&&!error.value&&<p>暂无可管理的支付配置</p>}
     {p&&<fieldset disabled={!writable()||busy.value} class="min-w-0 space-y-4">
      <div class="flex items-center justify-between"><strong>{p.Name}</strong>
       <label><input type="checkbox" v-model={p.Active}/> 启用此服务商</label></div>
      {!p.Configured&&<p class="text-muted-foreground">商户接入参数尚未配置，请联系技术人员后再启用。</p>}
      <div class="overflow-x-auto rounded-lg border"><table class="w-full min-w-[560px] text-center">
       <thead class="bg-muted"><tr>{['支付方式','代收启用','代收费率 (%)','代付启用','代付费率 (%)'].map(t=><th class="p-3">{t}</th>)}</tr></thead>
       <tbody>{names.map(n=><tr key={n} class="border-t"><td class="p-3 font-medium">{n==='BANK'?'银行卡':n}</td>
       {directions.flatMap(d=>{
        const r=p.Methods[n][d], label=n+(d==='Collection'?'代收':'代付')
        return [<td key={d}><input aria-label={label+'启用'} type="checkbox" v-model={r.Enabled}/></td>,
        <td key={d+'rate'} class="p-2"><input aria-label={label+'费率'} type="number" min="0" max="100" step="0.01" class={field+' max-w-32'} value={r.FeeBPS/100} onChange={e=>{const el=e.target as HTMLInputElement;if(!el.value||!el.validity.valid){el.value=String(r.FeeBPS/100);ElMessage.error('请输入 0 到 100 的费率，最多两位小数');return}r.FeeBPS=Math.round(Number(el.value)*100)}}/></td>]
       })}</tr>)}</tbody>
      </table></div>
      <p class="text-muted-foreground">代付用于放款，代收用于还款和展期。费率只计入平台成本。</p>
      {writable()&&<Button disabled={busy.value} onClick={()=>save(p)}>保存支付配置</Button>}
     </fieldset>}
    </CardContent>
   </Card>
  }
 }
})
