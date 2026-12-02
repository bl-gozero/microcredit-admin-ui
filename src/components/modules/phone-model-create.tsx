import { defineComponent, ref } from 'vue'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { apiData } from '@/lib/admin-auth'

const fields = [
  ['code', '型号编号', 64], ['brand', '品牌', 80], ['model', '型号名称', 160],
  ['limit', '可借额度', 20], ['year', '上市年份（选填）', 4], ['storage', '存储规格（选填）', 80],
] as const

export const PhoneModelCreate = defineComponent({
  props: { disabled: Boolean },
  emits: { created: () => true },
  setup(props, { emit }) {
    const empty = () => ({ code:'',brand:'',model:'',limit:'',year:'',storage:'',reason:'',enabled:false })
    const form = ref(empty())
    const open = ref(false)
    const saving = ref(false)
    const error = ref('')

    function setOpen(value: boolean) {
      if (saving.value || (value && props.disabled)) return
      open.value = value
      if (!value) {
        form.value = empty()
        error.value = ''
      }
    }

    async function save(event: Event) {
      event.preventDefault()
      if (saving.value) return
      const { enabled } = form.value
      const { code, brand, model, limit, year, storage, reason } = Object.fromEntries(
        Object.entries(form.value).flatMap(([key,value])=>typeof value==='string'?[[key,value.trim()]]:[]),
      )
      if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(code)) {
        error.value = '型号编号须以字母或数字开头，最多 64 位，可包含点、下划线和连字符'
        return
      }
      if (!brand || !model || !reason) { error.value = '请填写品牌、型号名称和操作原因'; return }
      if (!/^\d+(?:\.\d{1,2})?$/.test(limit)) { error.value = '可借额度须为正数，最多两位小数'; return }
      const [whole, fraction = ''] = limit.split('.')
      const minor = Number(whole + fraction.padEnd(2,'0'))
      if (!Number.isSafeInteger(minor) || minor < 1 || minor > 1_000_000_000) {
        error.value = '可借额度须在 0.01 至 10,000,000.00 之间'
        return
      }
      if (year && (!/^\d{4}$/.test(year)||Number(year)<1000)) { error.value = '上市年份须为四位年份'; return }

      saving.value = true
      error.value = ''
      try {
        await apiData('phone-models','POST',{
          code, title:model, status:enabled?'active':'disabled', reason,
          data:{ brand, model, limit:minor, ...(year?{year:Number(year)}:{}), ...(storage?{storage}:{}) },
        })
      } catch(e) {
        error.value=e instanceof Error?e.message:'新增型号失败，请重试'
        return
      } finally { saving.value=false }
      setOpen(false)
      emit('created')
    }

    return ()=><Dialog open={open.value} onOpenChange={setOpen}>
      <DialogTrigger render={<Button disabled={props.disabled} />}><Plus data-icon="inline-start" /> 新增型号</DialogTrigger>
      <DialogContent class="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>新增手机型号</DialogTitle>
          <DialogDescription>设置设备型号和可借额度。启用后可用于额度评估。</DialogDescription>
        </DialogHeader>
        <form class="grid gap-3" onSubmit={save}>
          {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
          <div class="grid gap-3 sm:grid-cols-2">
            {fields.map(([key,label,maxlength])=><div key={key} class="grid gap-1.5">
              <Label for={'model-create-'+key}>{label}</Label>
              <Input id={'model-create-'+key} maxlength={maxlength} disabled={saving.value}
                inputmode={key==='limit'?'decimal':key==='year'?'numeric':undefined} value={form.value[key]}
                onValueChange={(value:string)=>{form.value[key]=value}} />
            </div>)}
          </div>
          <div class="flex items-center gap-2">
            <Switch id="model-create-enabled" checked={form.value.enabled} disabled={saving.value}
              onCheckedChange={(value:boolean)=>{form.value.enabled=value}} />
            <Label for="model-create-enabled">创建后启用</Label>
          </div>
          <div class="grid gap-1.5">
            <Label for="model-create-reason">操作原因</Label>
            <Textarea id="model-create-reason" maxlength={500} disabled={saving.value} value={form.value.reason}
              onValueChange={(value:string)=>{form.value.reason=value}} />
          </div>
          <DialogFooter>
            <Button nativeType="button" variant="outline" disabled={saving.value} onClick={()=>setOpen(false)}>取消</Button>
            <Button nativeType="submit" disabled={saving.value}>{saving.value?'正在保存':'保存型号'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  },
})
