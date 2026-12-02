import { defineComponent, ref, useId, type PropType } from 'vue'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { apiData } from '@/lib/admin-auth'
import { announcementBody, editAnnouncement } from '@/lib/page-data'

export const announcementTypes = ['系统公告', '产品公告', '服务通知', '维护通知', '政策更新通知'] as const

export const AnnouncementCreate = defineComponent({
  props: {
    disabled: Boolean,
    notice: Object as PropType<{id:string; title:string; type:string; status:string}>,
  },
  emits: { saved: () => true },
  setup(props,{emit}) {
    const blank=()=>({title:'',type:'',content:'',reason:''})
    const form=ref(blank())
    const open=ref(false)
    const saving=ref(false)
    const error=ref('')
    const fieldId=useId()
    let code=''
    function setOpen(value:boolean) {
      if(saving.value||(value&&props.disabled))return
      if(value&&props.notice) {
        const {id,title,type}=props.notice
        form.value={title,type,content:announcementBody(id),reason:''}
      }
      open.value=value
      if(!value){form.value=blank();error.value='';code=''}
    }
    async function save(event:Event) {
      event.preventDefault()
      if(saving.value)return
      const {title,type,content,reason}=form.value
      if(!title.trim()||!announcementTypes.some(value=>value===type)||!content.trim()||!reason.trim()){
        error.value='请填写标题、公告类型、正文和操作原因'
        return
      }
      saving.value=true
      error.value=''
      try {
        const payload = {title:title.trim(),reason:reason.trim(),data:{type,content:content.trim()}}
        if(props.notice) {
          await editAnnouncement(props.notice.id,payload)
        } else {
          code ||= 'ann-'+globalThis.crypto.randomUUID()
          await apiData('operations','POST',{...payload,code,status:'draft'})
        }
      } catch(e) {
        error.value=e instanceof Error?e.message:'无法保存公告，请重试'
        return
      } finally {saving.value=false}
      setOpen(false)
      emit('saved')
    }
    return ()=><Dialog open={open.value} onOpenChange={setOpen}>
      {props.notice
        ? <DialogTrigger render={<Button variant="link" size="sm" class="h-auto p-0" disabled={props.disabled}/>}>编辑</DialogTrigger>
        : <DialogTrigger render={<Button disabled={props.disabled}/>}><Plus data-icon="inline-start" /> 新建公告</DialogTrigger>}
      <DialogContent class="sm:max-w-2xl">
        <DialogHeader><DialogTitle>{props.notice?'编辑公告':'新建公告'}</DialogTitle>
          <DialogDescription>{props.notice
            ? `编号 ${props.notice.id} · 状态 ${props.notice.status}`
            : '保存为草稿后，可在公告列表中发布。'}</DialogDescription></DialogHeader>
        <form class="grid gap-3" onSubmit={save}>
          {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
          <div class="grid gap-1.5"><Label for={fieldId+'-title'}>公告标题</Label>
            <Input id={fieldId+'-title'} maxlength={160} disabled={saving.value} value={form.value.title}
              onValueChange={(value:string)=>{form.value.title=value}} /></div>
          <div class="grid gap-1.5"><Label for={fieldId+'-type'}>公告类型</Label>
            <select id={fieldId+'-type'} disabled={saving.value} class="h-9 rounded-md border bg-background px-2 text-sm" v-model={form.value.type}>
              <option value="">请选择公告类型</option>{announcementTypes.map(type=><option value={type} key={type}>{type}</option>)}
            </select></div>
          <div class="grid gap-1.5"><Label for={fieldId+'-content'}>公告正文</Label>
            <Textarea id={fieldId+'-content'} rows={6} maxlength={2000} disabled={saving.value} value={form.value.content}
              onValueChange={(value:string)=>{form.value.content=value}} /></div>
          <div class="grid gap-1.5"><Label for={fieldId+'-reason'}>操作原因</Label>
            <Textarea id={fieldId+'-reason'} maxlength={500} disabled={saving.value} value={form.value.reason}
              onValueChange={(value:string)=>{form.value.reason=value}} /></div>
          <DialogFooter>
            <Button nativeType="button" variant="outline" disabled={saving.value} onClick={()=>setOpen(false)}>取消</Button>
            <Button nativeType="submit" disabled={saving.value}>{saving.value?'正在保存':props.notice?'保存修改':'保存草稿'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  },
})
