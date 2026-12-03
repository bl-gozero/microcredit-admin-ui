import { canOperatePage } from '@/lib/admin-auth'
import { defineComponent, ref } from 'vue'
import { ActionDialog } from '@/components/admin/action-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { recordData, runRecordAction, saveRecordData } from '@/lib/page-data'

export const RecordPreview = defineComponent({
  props:{label:{type:String,required:true},title:{type:String,required:true},value:String},
  setup(props,{slots}){
    return ()=><Dialog>
      <DialogTrigger render={slots.trigger?.()[0]??<Button variant="link" size="sm" class="h-auto p-0"/>}>{slots.trigger ? null : props.label}</DialogTrigger>
      <DialogContent class="sm:max-w-2xl">
        <DialogHeader><DialogTitle>{props.title}</DialogTitle></DialogHeader>
        <pre class="max-h-96 overflow-auto whitespace-pre-wrap break-words text-sm">{props.value || '暂无内容'}</pre>
      </DialogContent>
    </Dialog>
  },
})

export const TemplateBodyEditor = defineComponent({
  props:{resource:{type:String,required:true},code:{type:String,required:true},title:{type:String,required:true}},
  setup(props){
    const content=ref('')
    const load=()=>{content.value=String(recordData(props.resource,props.code)?.data.content??'')}
    async function save(reason:string){
      const value=content.value.trim()
      if(!value)throw new Error('请填写模板正文')
      if(props.resource==='contract-templates'){
        await runRecordAction(props.resource,props.code,'version',reason,{content:value})
      }else{
        await saveRecordData(props.resource,props.code,{content:value},reason)
      }
    }
    return ()=>canOperatePage()?<ActionDialog
      trigger={<Button variant="link" size="sm" class="h-auto p-0" onClick={load}>编辑</Button>}
      title={props.title} requireReason onConfirm={save}>
      <Textarea aria-label="模板正文" rows={7} maxlength={props.resource==='contract-templates'?20000:2000}
        value={content.value} onValueChange={(value:string)=>{content.value=value}}/>
    </ActionDialog>:null
  },
})
