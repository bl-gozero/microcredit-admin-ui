import { defineComponent, ref, useId, type PropType } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { apiData } from '@/lib/admin-auth'
import { recordData, refreshAfterWrite, riskRules } from '@/lib/page-data'

type Rule = (typeof riskRules)[number]
const actions = ['拒绝申请','转人工复核','阻断放款','风险预警']

export const RiskRuleDialog = defineComponent({
  props:{rule:Object as PropType<Rule>},
  setup(props){
    const open=ref(false), saving=ref(false), error=ref('')
    const form=ref({title:'',description:'',action:'',reason:''})
    const field=useId()
    function setOpen(value:boolean){
      if(saving.value)return
      error.value=''
      form.value={title:props.rule?.name??'',description:props.rule?.desc??'',action:props.rule?.action??'',reason:''}
      open.value=value
    }
    async function save(event:Event){
      event.preventDefault()
      if(saving.value)return
      const {title,description,action,reason}=form.value
      if(!title.trim()||!description.trim()||!actions.includes(action)||!reason.trim()){
        error.value='请填写规则名称、触发条件、命中动作和操作原因'
        return
      }
      saving.value=true;error.value=''
      try{
        const row=props.rule&&recordData('risk',props.rule.recordId)
        if(props.rule&&!row)throw new Error('规则不存在，请刷新列表')
        await apiData(row?'risk/'+row.id:'risk',row?'PATCH':'POST',{
          title:title.trim(),reason:reason.trim(),data:{kind:'rule',description:description.trim(),action},
        })
        open.value=false
        await refreshAfterWrite('risk')
      }catch(e){error.value=e instanceof Error?e.message:'保存失败，请重试'}
      finally{saving.value=false}
    }
    return ()=><Dialog open={open.value} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={props.rule?'link':'default'} size="sm" class={props.rule?'h-auto p-0':undefined}/>}>{props.rule?'编辑':'新增规则'}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{props.rule?'编辑风险规则':'新增风险规则'}</DialogTitle>
          <DialogDescription>{props.rule?'修改规则配置供人工参考。':'新增规则默认停用，配置供人工参考。'}</DialogDescription>
        </DialogHeader>
        <form class="grid gap-3" onSubmit={save}>
          {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
          <div class="grid gap-1.5"><Label for={field+'-title'}>规则名称</Label>
            <Input id={field+'-title'} value={form.value.title} maxlength={160} disabled={saving.value} onValueChange={(v:string)=>{form.value.title=v}}/></div>
          <div class="grid gap-1.5"><Label for={field+'-description'}>触发条件说明</Label>
            <Textarea id={field+'-description'} value={form.value.description} maxlength={2000} disabled={saving.value} onValueChange={(v:string)=>{form.value.description=v}}/></div>
          <div class="grid gap-1.5"><Label for={field+'-action'}>命中动作</Label>
            <select id={field+'-action'} v-model={form.value.action} disabled={saving.value} class="h-9 rounded-md border bg-background px-2 text-sm">
              <option value="">请选择命中动作</option>
              {actions.map(action=><option key={action} value={action}>{action}</option>)}
            </select></div>
          <div class="grid gap-1.5"><Label for={field+'-reason'}>操作原因</Label>
            <Textarea id={field+'-reason'} value={form.value.reason} maxlength={500} disabled={saving.value} onValueChange={(v:string)=>{form.value.reason=v}}/></div>
          <DialogFooter>
            <Button nativeType="button" variant="outline" disabled={saving.value} onClick={()=>setOpen(false)}>取消</Button>
            <Button nativeType="submit" disabled={saving.value}>{saving.value?'正在保存':'保存'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  },
})
