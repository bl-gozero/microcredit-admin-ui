import { defineComponent, ref, useId } from 'vue'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { apiData } from '@/lib/admin-auth'
import { loadPhoneModel } from '@/lib/page-data'

const fields = [
  ['brand', '品牌', 80], ['model', '型号名称', 160],
  ['limit', '评估价格', 20], ['year', '上市年份（选填）', 4], ['storage', '存储规格（选填）', 80],
] as const

export const PhoneModelDialog = defineComponent({
  props: { disabled: Boolean, modelId: String },
  emits: { saved: () => true },
  setup(props, { emit }) {
    const empty = () => ({brand:'',model:'',limit:'',year:'',storage:'',enabled:false })
    const form = ref(empty())
    const open = ref(false)
    const saving = ref(false)
    const loading = ref(false)
    const loaded = ref(false)
    const field = useId()
    let original: Record<string, unknown> = {}
    let request = 0
    const error = ref('')

    async function load(id: string) {
      const sequence = ++request
      loading.value = true
      loaded.value = false
      error.value = ''
      try {
        const row = await loadPhoneModel(id)
        if (sequence !== request) return
        original = row.data
        const { brand, model, limit, year, storage } = original
        form.value = {
          brand: typeof brand === 'string' ? brand : '',
          model: typeof model === 'string' ? model : row.title,
          limit: typeof limit === 'number' ? (limit / 100).toFixed(2) : '',
          year: year == null ? '' : String(year),
          storage: typeof storage === 'string' ? storage : '',
          enabled: row.status === 'active',
        }
        loaded.value = true
      } catch (cause) {
        if (sequence === request) error.value = cause instanceof Error ? cause.message : '加载型号失败'
      } finally {
        if (sequence === request) loading.value = false
      }
    }

    function setOpen(value: boolean) {
      if (saving.value || (value && props.disabled)) return
      open.value = value
      if (value && props.modelId) void load(props.modelId)
      if (!value) {
        request++
        original = {}
        form.value = empty()
        loading.value = false
        loaded.value = false
        error.value = ''
      }
    }

    async function save(event: Event) {
      event.preventDefault()
      if (saving.value || (props.modelId && !loaded.value)) return
      const { enabled } = form.value
      const { brand, model, limit, year, storage } = Object.fromEntries(
        Object.entries(form.value).flatMap(([key,value])=>typeof value==='string'?[[key,value.trim()]]:[]),
      )
      if (!brand || !model) { error.value = '请填写品牌、型号名称'; return }
      if (!/^\d+(?:\.\d{1,2})?$/.test(limit)) { error.value = '评估价格须为非负数，最多两位小数'; return }
      const [whole, fraction = ''] = limit.split('.')
      const minor = Number(whole + fraction.padEnd(2,'0'))
      if (!Number.isSafeInteger(minor) || minor < 0 || minor > 1_000_000_000) {
        error.value = '评估价格须在 0 至 10,000,000.00 之间'
        return
      }
      if (year && (!/^\d{4}$/.test(year)||Number(year)<1000)) { error.value = '上市年份须为四位年份'; return }

      saving.value = true
      error.value = ''
      try {
        const path = props.modelId ? 'phone-models/'+encodeURIComponent(props.modelId) : 'phone-models'
        await apiData(path, props.modelId?'PATCH':'POST',{
          title:model, status:enabled?'active':'disabled',
          data:{ ...original, brand, model, limit:minor, year:year?Number(year):undefined, storage:storage||undefined },
        })
      } catch(e) {
        error.value=e instanceof Error?e.message:'保存型号失败，请重试'
        return
      } finally { saving.value=false }
      setOpen(false)
      emit('saved')
    }

    return ()=><Dialog open={open.value} onOpenChange={setOpen}>
      <DialogTrigger render={<Button disabled={props.disabled} variant={props.modelId?'link':'default'} />}>
        {props.modelId ? '编辑' : <><Plus data-icon="inline-start" /> 新增型号</>}
      </DialogTrigger>
      <DialogContent class="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{props.modelId?'编辑手机型号':'新增手机型号'}</DialogTitle>
          <DialogDescription>设置设备型号和评估价格。价格为 0 时使用系统默认初始额度。</DialogDescription>
        </DialogHeader>
        {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
        {loading.value ? <p role="status">正在加载型号…</p> : props.modelId && !loaded.value ?
          <Button variant="outline" onClick={()=>void load(props.modelId!)}>重试加载</Button> :
          <form class="grid gap-3" onSubmit={save}>
          <div class="grid gap-3 sm:grid-cols-2">
            {fields.map(([key,label,maxlength])=><div key={key} class="grid gap-1.5">
              <Label for={field+'-'+key}>{label}</Label>
              <Input id={field+'-'+key} maxlength={maxlength} disabled={saving.value}
                inputmode={key==='limit'?'decimal':key==='year'?'numeric':undefined} value={form.value[key]}
                onValueChange={(value:string)=>{form.value[key]=value}} />
            </div>)}
          </div>
          <div class="flex items-center gap-2">
            <Switch id={field+'-enabled'} checked={form.value.enabled} disabled={saving.value}
              onCheckedChange={(value:boolean)=>{form.value.enabled=value}} />
            <Label for={field+'-enabled'}>{props.modelId?'启用':'创建后启用'}</Label>
          </div>
          <DialogFooter>
            <Button nativeType="button" variant="outline" disabled={saving.value} onClick={()=>setOpen(false)}>取消</Button>
            <Button nativeType="submit" disabled={saving.value}>{saving.value?'正在保存':'保存型号'}</Button>
          </DialogFooter>
        </form>}
      </DialogContent>
    </Dialog>
  },
})
