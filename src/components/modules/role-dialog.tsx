import { defineComponent, ref, type PropType } from 'vue'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { adminAccount, apiData, type PageGrant } from '@/lib/admin-auth'
import { navGroups } from '@/lib/nav'
import { recordData } from '@/lib/page-data'

const readOnlyPages = new Set(['/', '/applications', '/bills', '/permissions'])

export const RoleDialog = defineComponent({
  props:{role:Object as PropType<{id:string;name:string}>,disabled:Boolean},
  emits:{saved:()=>true},
  setup(props,{emit}){
    const open=ref(false), loading=ref(false), saving=ref(false), loaded=ref(false)
    const name=ref(''), reason=ref(''), error=ref('')
    const grants=ref<Record<string,PageGrant>>({})
    const editable=()=>adminAccount.value?.username==='admin'
    async function setOpen(value:boolean) {
      if(saving.value || loading.value || (value&&props.disabled))return
      open.value=value
      if(!value)return
      grants.value={}; reason.value=''; error.value=''; loaded.value=!props.role
      name.value=props.role?.name??''
      if(!props.role)return
      loading.value=true
      try{
        const row=recordData('roles',props.role.id)
        if(!row)throw new Error('角色记录不存在，请刷新列表')
        grants.value=await apiData('role-pages/'+row.id)
        loaded.value=true
      }catch(e){error.value=e instanceof Error?e.message:'加载授权失败'}
      finally{loading.value=false}
    }
    function change(path:string,key:keyof PageGrant,checked:boolean){
      const next={...(grants.value[path]??{read:false,write:false}),[key]:checked}
      if(!next.read)next.write=false
      grants.value[path]=next
    }
    async function save(event:Event){
      event.preventDefault()
      if(saving.value||!loaded.value||!editable())return
      if(!name.value.trim()||Array.from(name.value.trim()).length>80||!reason.value.trim()){
        error.value='请填写角色名称和操作原因';return
      }
      saving.value=true; error.value=''
      try{
        const row=props.role&&recordData('roles',props.role.id)
        if(props.role&&!row)throw new Error('角色记录不存在，请刷新列表')
        await apiData(row?'role-pages/'+row.id:'role-pages',row?'PATCH':'POST',
          {name:name.value.trim(),reason:reason.value.trim(),pages:grants.value})
        open.value=false
        emit('saved')
      }catch(e){error.value=e instanceof Error?e.message:'保存失败'}
      finally{saving.value=false}
    }
    return ()=><Dialog open={open.value} onOpenChange={setOpen}>
      <DialogTrigger render={<Button disabled={props.disabled} variant={props.role?'outline':'default'}/>}>
        {props.role?(editable()?'编辑授权':'查看授权'):'新增角色'}
      </DialogTrigger>
      <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader><DialogTitle>{props.role?props.role.name:'新增角色'}</DialogTitle>
          <DialogDescription>可见允许进入页面，可操作允许执行该页面的修改等操作。</DialogDescription></DialogHeader>
        <form class="grid gap-3" onSubmit={save}>
          {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
          {loading.value&&<p>正在加载授权…</p>}
          {!props.role&&<Label>角色名称<Input value={name.value} maxlength={80} disabled={saving.value} onValueChange={(v:string)=>{name.value=v}}/></Label>}
          {loaded.value&&navGroups.map(group=><fieldset key={group.label} class="grid gap-2 rounded-md border p-3">
            <legend class="px-1 font-medium">{group.label}</legend>
            {group.items.map(item=><div key={item.href} class="grid grid-cols-[1fr_5rem_5rem] items-center gap-2 text-sm">
              <span>{item.title}</span>
              <label class="flex items-center gap-1"><input type="checkbox" checked={grants.value[item.href]?.read??false}
                aria-label={item.title+' 可见'} disabled={!editable()||saving.value}
                onChange={e=>change(item.href,'read',(e.target as HTMLInputElement).checked)}/>可见</label>
              {!readOnlyPages.has(item.href)&&<label class="flex items-center gap-1"><input type="checkbox" checked={grants.value[item.href]?.write??false}
                aria-label={item.title+' 可操作'} disabled={!editable()||saving.value||!grants.value[item.href]?.read}
                onChange={e=>change(item.href,'write',(e.target as HTMLInputElement).checked)}/>可操作</label>}
            </div>)}
          </fieldset>)}
          {editable()&&<Label>操作原因<Textarea value={reason.value} maxlength={500} disabled={saving.value} onValueChange={(v:string)=>{reason.value=v}}/></Label>}
          <DialogFooter><Button nativeType="button" variant="outline" disabled={saving.value||loading.value} onClick={()=>setOpen(false)}>关闭</Button>
            {editable()&&<Button nativeType="submit" disabled={saving.value||!loaded.value}>{saving.value?'正在保存':'保存'}</Button>}</DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  },
})
