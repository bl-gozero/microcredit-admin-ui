import PaymentSettings from './payment-settings'
import { canAccessPage, canOperatePage } from '@/lib/admin-auth'
import { adminTimeZone, reportTimeZone, setAdminTimeZone, zoneOptions } from '@/lib/admin-time'
import { defineComponent, onMounted, reactive, ref, shallowRef } from 'vue'
import { ElMessage, ElOption, ElSelect, ElTimePicker } from 'element-plus'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { ActionDialog } from '@/components/admin/action-dialog'
import { RecordPreview } from './record-dialogs'
import { confirmChange, countryConfigs, recordData, refreshAfterWrite, saveSystemConfig, systemSettings } from '@/lib/page-data'

import { apiData } from '@/lib/admin-auth'

type CC = (typeof countryConfigs)[number]
type ConfigResource = 'regions'

type CreditRules = {
  standardMinor: number; reducedMinor: number; assessmentMultiplierBps: number;
  thresholdMinor: number; graceDays: number; capMinor: number; defaultInitialMinor: number
}
type CreditResponse = {rules:CreditRules;incompleteHistory:number;incompleteApplicationCodes:string[]}
const creditFields = [
  ['defaultInitialMinor','默认初始额度',100],
  ['standardMinor','按时结清提额',100],
  ['reducedMinor','降档或轻度逾期提额',100],
  ['assessmentMultiplierBps','首次手机评估额度倍数',10000],
  ['thresholdMinor','当前额度降档门槛',100],
  ['graceDays','允许提额的逾期天数上限',1],
  ['capMinor','可借额度上限',100],
] as const

const RealSMSCard = defineComponent({
  setup() {
    const path = 'settings/real-sms'
    const enabled = ref(false)
    const ready = ref(false)
    const busy = ref(false)
    const error = ref('')

    async function load() {
      busy.value = true
      error.value = ''
      try {
        const result = await apiData<{ enabled: boolean }>(path)
        enabled.value = result.enabled
        ready.value = true
      } catch (failure) {
        error.value = failure instanceof Error ? failure.message : '读取真实短信设置失败'
      } finally {
        busy.value = false
      }
    }

    async function save() {
      if (!ready.value || busy.value || !canOperatePage()) return
      busy.value = true
      error.value = ''
      try {
        const result = await apiData<{ enabled: boolean }>(path, 'PUT', { enabled: enabled.value })
        enabled.value = result.enabled
        ElMessage.success('真实短信设置已保存')
      } catch (failure) {
        error.value = failure instanceof Error ? failure.message : '保存真实短信设置失败'
      } finally {
        busy.value = false
      }
    }

    onMounted(load)
    return () => <Card>
      <CardHeader>
        <CardTitle class="text-sm">真实短信</CardTitle>
        <CardDescription>开启后，所有模式都可发送真实的验证码和业务通知短信。</CardDescription>
      </CardHeader>
      <CardContent class="grid gap-3">
        <div class="flex items-center justify-between gap-4">
          <Label for="s-real-sms">发送真实短信</Label>
          <Switch id="s-real-sms" checked={enabled.value} disabled={!ready.value || busy.value || !canOperatePage()}
            onCheckedChange={(value: boolean) => { enabled.value = value }} />
        </div>
        {error.value && <p role="alert" class="text-sm text-destructive">{error.value}</p>}
      </CardContent>
      <CardFooter class="justify-end">
        {!ready.value && error.value && <Button disabled={busy.value} variant="outline" onClick={load}>重新加载</Button>}
        {ready.value && canOperatePage() && <Button disabled={busy.value} onClick={save}>保存短信设置</Button>}
      </CardFooter>
    </Card>
  },
})

const LockCostCard = defineComponent({
  setup() {
    const path='settings/lock-cost'
    const amount=ref(''), extension=ref(''), rate=ref(''), ready=ref(false), saving=ref(false), error=ref('')
    type Cost = {usdMinor:number;extensionUsdMinor:number;rateMicros:number}
    async function load() {
      try {
        const result=await apiData<Cost>(path)
        amount.value=String(result.usdMinor/100)
        extension.value=String((result.extensionUsdMinor??400)/100)
        rate.value=result.rateMicros ? String(result.rateMicros/1_000_000) : ''
        ready.value=true
      } catch (e) {
        error.value=e instanceof Error?e.message:'读取锁机费用失败'
      }
    }
    onMounted(load)
    async function save() {
      error.value=''
      if (!/^\d+(?:\.\d{1,2})?$/.test(amount.value) || !/^\d+(?:\.\d{1,2})?$/.test(extension.value) || (rate.value && !/^\d+(?:\.\d{1,6})?$/.test(rate.value))) {
        error.value='请输入有效的费用和汇率'
        return
      }
      saving.value=true
      try {
        await apiData(path,'PUT',{usdMinor:Math.round(Number(amount.value)*100),extensionUsdMinor:Math.round(Number(extension.value)*100),rateMicros:Math.round(Number(rate.value)*1_000_000)})
        ElMessage.success('锁机费用已保存')
      } catch (e) {
        error.value=e instanceof Error?e.message:'保存失败'
      } finally {
        saving.value=false
      }
    }
    return ()=><Card>
      <CardHeader><CardTitle>Google 授权锁机费用</CardTitle><CardDescription>授权和每次展期成功时分别记录平台成本，共用结算汇率。汇率留空时，PKR 金额标为待折算。</CardDescription></CardHeader>
      <CardContent class="grid gap-4 sm:grid-cols-3">
        <label class="grid gap-2">授权费用（USD）<input class="rounded-md border bg-background px-3 py-2" inputmode="decimal" value={amount.value} disabled={!ready.value||saving.value||!canOperatePage()} onInput={(e:Event)=>{amount.value=(e.target as HTMLInputElement).value}} /></label>
        <label class="grid gap-2">展期费用（USD）<input class="rounded-md border bg-background px-3 py-2" inputmode="decimal" value={extension.value} disabled={!ready.value||saving.value||!canOperatePage()} onInput={(e:Event)=>{extension.value=(e.target as HTMLInputElement).value}} /></label>
        <label class="grid gap-2">结算汇率（1 USD 对应 PKR）<input class="rounded-md border bg-background px-3 py-2" inputmode="decimal" value={rate.value} disabled={!ready.value||saving.value||!canOperatePage()} onInput={(e:Event)=>{rate.value=(e.target as HTMLInputElement).value}} /></label>
        {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
      </CardContent>
      {canOperatePage()&&<CardFooter><Button disabled={!ready.value||saving.value} onClick={save}>保存</Button></CardFooter>}
    </Card>
  },
})

const FirstLoanRatesCard = defineComponent({
  setup() {
    const fields = [
      ['low', '低于 15,000'],
      ['middle', '15,000 至 30,000（含两端）'],
      ['high', '高于 30,000'],
    ] as const
    type Tier = typeof fields[number][0]
    const values = reactive<Record<Tier, string>>({ low: '', middle: '', high: '' })
    const ready = ref(false), busy = ref(false), error = ref('')
    const path = 'settings/first-loan-rates'

    async function load() {
      busy.value = true
      error.value = ''
      try {
        const rates = await apiData<Record<Tier, number>>(path)
        for (const [key] of fields) values[key] = String(rates[key])
        ready.value = true
      } catch (failure) {
        error.value = failure instanceof Error ? failure.message : '首贷比例加载失败'
      } finally {
        busy.value = false
      }
    }

    async function save() {
      if (fields.some(([key]) => !/^(?:[1-9]\d?|100)$/.test(values[key].trim()))) {
        error.value = '首贷比例须为 1 至 100 的整数'
        return
      }
      busy.value = true
      error.value = ''
      try {
        await apiData(path, 'PUT', Object.fromEntries(fields.map(([key]) => [key, Number(values[key])])))
        ElMessage.success('首贷比例已保存')
      } catch (failure) {
        error.value = failure instanceof Error ? failure.message : '首贷比例保存失败'
      } finally {
        busy.value = false
      }
    }

    onMounted(load)
    return () => <Card>
      <CardHeader><CardTitle class="text-sm">首贷比例规则</CardTitle><CardDescription>按手机评估价格分档，计算首次借款金额。</CardDescription></CardHeader>
      <CardContent class="grid gap-4 sm:grid-cols-3">
        {error.value && <p role="alert" class="text-sm text-destructive sm:col-span-3">{error.value}</p>}
        {!ready.value && busy.value && <p role="status">正在加载首贷比例</p>}
        {ready.value && fields.map(([key,label]) => <div key={key} class="grid gap-1.5">
          <Label for={'first-loan-'+key}>{label}（%）</Label>
          <Input id={'first-loan-'+key} inputmode="numeric" value={values[key]} disabled={busy.value || !canOperatePage()}
            onValueChange={(value: string) => { values[key] = value }} />
        </div>)}
      </CardContent>
      <CardFooter class="justify-end">
        {!ready.value && error.value && <Button variant="outline" disabled={busy.value} onClick={load}>重新加载</Button>}
        {ready.value && canOperatePage() && <Button disabled={busy.value} onClick={save}>保存首贷比例</Button>}
      </CardFooter>
    </Card>
  },
})

const CreditRulesCard = defineComponent({
  setup(){
    const saved=ref<CreditResponse>()
    const inputs=reactive<Record<string,string>>({})
    const error=ref(''), notice=ref('')
    const loading=ref(false), saving=ref(false)
    async function load(){
      if(loading.value)return
      loading.value=true
      error.value=''
      try {
        saved.value=await apiData<CreditResponse>('settings/credit-increase')
        for(const [key,,scale] of creditFields)inputs[key]=String(saved.value.rules[key]/scale)
      }catch(e){error.value=e instanceof Error?e.message:'提额规则加载失败'}
      finally{loading.value=false}
    }
    async function save(){
      if(!canOperatePage()||saving.value||!saved.value)return
      error.value=''
      notice.value=''
      const rules:Partial<CreditRules>={}
      for(const [key,label,scale] of creditFields){
        const digits=scale===10000?4:scale===100?2:0
        const raw=inputs[key]?.trim()??''
        if(!/^\d+(?:\.\d+)?$/.test(raw)||(raw.split('.')[1]?.length??0)>digits){
          error.value=label+'格式无效';return
        }
        const value=Math.round(Number(raw)*scale)
        if(!Number.isSafeInteger(value)){error.value=label+'超出范围';return}
        rules[key]=value
      }
      saving.value=true
      try{
        await apiData('settings/credit-increase','PUT',{rules})
        notice.value='提额规则已保存'
        await load()
      }catch(e){error.value=e instanceof Error?e.message:'提额规则保存失败'}
      finally{saving.value=false}
    }
    onMounted(load)
    return ()=> <Card>
      <CardHeader><CardTitle class="text-sm">初始额度与结清提额规则</CardTitle><CardDescription>未匹配手机型号时使用默认初始额度，结清后按提额规则判断。</CardDescription></CardHeader>
      <CardContent class="grid gap-4 sm:grid-cols-2">
        {error.value&&<p role="alert" class="text-sm text-destructive sm:col-span-2">{error.value}</p>}
        {notice.value&&<p role="status" class="text-sm sm:col-span-2">{notice.value}</p>}
        {saved.value?<>
          {creditFields.map(([key,label])=><div key={key} class="grid gap-1.5">
            <Label for={'credit-'+key}>{label}</Label>
            <Input id={'credit-'+key} inputmode={key==='graceDays'?'numeric':'decimal'} value={inputs[key]}
              disabled={!canOperatePage()||saving.value} onValueChange={(v:string)=>{inputs[key]=v}} />
          </div>)}
          {saved.value.incompleteHistory>0&&<p class="text-sm text-muted-foreground sm:col-span-2">有 {saved.value.incompleteHistory} 笔历史结清记录缺少账单或还款时间，待核对。{saved.value.incompleteApplicationCodes.join('、')}{saved.value.incompleteHistory>saved.value.incompleteApplicationCodes.length?'（仅显示前 25 笔）':''}</p>}
        </>:loading.value?<p role="status">正在加载提额规则</p>:null}
      </CardContent>
      <CardFooter class="flex-wrap justify-end gap-2">
        {error.value&&!saving.value&&<Button variant="outline" disabled={loading.value} onClick={load}>重新加载</Button>}
        {canOperatePage()&&<Button disabled={saving.value||loading.value||!saved.value} onClick={save}>{saving.value?'保存中…':'保存提额规则'}</Button>}
      </CardFooter>
    </Card>
  },
})


const configFields = {
  regions: [['lang', '语言'], ['currency', '币种'], ['dateFormat', '日期格式'], ['tz', '时区']],
} as const
const configLabel = { regions: '地区' }
const statusFilter = [{ key: 'enabled', label: '状态', options: [{ value: 'true', label: '已启用' }, { value: 'false', label: '已停用' }] }]

const ConfigEditor = defineComponent({
  props: { resource: { type: String as () => ConfigResource, required: true }, row: Object as () => CC },
  setup(props) {
    const form = reactive<Record<string, string>>({})
    function reset() {
      const row = props.row
      const record = row && recordData(props.resource, row.code)
      form.name = row?.name ?? ''
      form.code = row?.code ?? ''
      for (const [key] of configFields[props.resource]) form[key] = String(record?.data[key] ?? '')
    }
    async function save(reason: string) {
      const { resource, row } = props
      const title = form.name.trim()
      const code = form.code.trim().toUpperCase()
      const data = Object.fromEntries(configFields[resource].map(([key]) => [key, form[key].trim()]))
      if (!title || Object.values(data).some(value => !value)) throw new Error('请填写所有配置项')
      if (resource === 'regions' && ((!row && !/^[A-Z]{2}$/.test(code)) || !/^[A-Z]{3}$/.test(data.currency.toUpperCase()))) {
        throw new Error('地区代码须为两位英文字母，币种须为三位英文字母')
      }
      if (row) {
        await saveSystemConfig(resource, configPath(resource, row), 'PATCH', { title, data, reason })
      } else {
        await saveSystemConfig(resource, resource, 'POST', { title, ...(resource === 'regions' ? { code } : {}), data, reason })
      }
    }
    function input(key: string, label: string, maxlength: number, readonly = false) {
      return <Label class="grid gap-1.5">{label}
        <Input value={form[key] ?? ''} maxlength={maxlength} readonly={readonly} onValueChange={(value:string) => { form[key] = value }} />
      </Label>
    }
    return () => <ActionDialog
      trigger={<Button size="sm" variant={props.row ? 'ghost' : 'default'} onClick={reset}>{props.row ? '编辑' : `新增${configLabel[props.resource]}`}</Button>}
      title={`${props.row ? '编辑' : '新增'}${configLabel[props.resource]}`}
      description={props.row ? undefined : '新增配置默认停用。'}
      confirmLabel="保存"  onConfirm={save}
    >
      <div class="grid gap-3">
        {input('name', `${configLabel[props.resource]}名称`, 160)}
        {props.resource === 'regions' && input('code', '地区代码', 2, !!props.row)}
        {configFields[props.resource].map(([key, label]) => <div key={key}>{input(key, label, 80)}</div>)}
      </div>
    </ActionDialog>
  },
})

function configPath(resource: ConfigResource, row: CC) {
  const record = recordData(resource, row.code)
  if (!record) throw new Error('配置不存在，请刷新列表')
  return `${resource}/${record.id}`
}

function configStatus(resource: ConfigResource, row: CC) {
  const action = row.enabled ? '停用' : '启用'
  if (!canOperatePage()) return <Switch checked={row.enabled} disabled aria-label={`配置状态 ${row.name}`} />
  return <ActionDialog
    trigger={<button type="button" role="switch" aria-checked={row.enabled} aria-label={`${action} ${row.name}`}
      class={`size-4 rounded border text-xs leading-none focus-visible:ring-2 ${row.enabled ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>
      {row.enabled ? '✓' : ''}
    </button>}
    title={`确认${action}「${row.name}」`}
    onConfirm={(reason:string) => saveSystemConfig(resource, configPath(resource, row)+'/status', 'POST', { reason, status: row.enabled ? 'disabled' : 'active' })}
  />
}

function configActions(resource: ConfigResource, row: CC) {
  const data = recordData(resource, row.code)?.data
  const details = [
    `名称  ${row.name}`,
    `编号  ${row.code}`,
    `状态  ${row.enabled ? '已启用' : '已停用'}`,
    ...configFields[resource].map(([key, label]) => `${label}  ${data?.[key] ?? '—'}`),
  ].join('\n')
  return <div class="flex items-center justify-end gap-2">
    <RecordPreview label="查看" title={row.name} value={details} />
    {canOperatePage() && <>
      <ConfigEditor resource={resource} row={row} />
      <ActionDialog
        trigger={<Button size="sm" variant="ghost" class="text-destructive">删除</Button>}
        title={`删除「${row.name}」`} description="删除后配置会从列表隐藏，历史记录仍可查询。"
        confirmLabel="删除" destructive
        onConfirm={(reason:string) => saveSystemConfig(resource, configPath(resource, row)+'/archive', 'POST', { reason })}
      />
    </>}
  </div>
}

const Field = defineComponent({
  name: "Field",
  inheritAttrs: false,
  emits:['change'],
  setup(_, { attrs, emit }) {
    function render({ id, label, defaultValue, hint }: { id: string; label: string; defaultValue: string; hint?: string }) {
      return (
        <div class="flex flex-col gap-1.5">
          <Label for={id}>{label}</Label>
          <Input id={id} value={defaultValue} onValueChange={(value:string)=>emit('change',value)} />
          {hint ? <p class="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
      )
    }
    return () => render(attrs as never)
  },
})

const UserAppModeCard = defineComponent({
  setup() {
    const mode = ref<'loan'|'ledger'>()
    const busy = ref(false)
    const error = ref('')
    const switchVersion = ref(0)
    async function load(next?:'loan'|'ledger') {
      busy.value = true
      error.value = ''
      try {
        const result = next
          ? await apiData<{mode:'loan'|'ledger'}>('settings/app-mode','PUT',{mode:next})
          : await apiData<{mode:'loan'|'ledger'}>('settings/app-mode')
        mode.value = result.mode
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '应用模式请求失败'
        if (next) switchVersion.value++
      } finally { busy.value = false }
    }
    onMounted(()=>void load())
    return () => <Card class="max-w-3xl">
      <CardHeader>
        <CardTitle>用户端应用模式</CardTitle>
        <CardDescription>切换支持双模式的用户端默认入口。独立记账版始终使用记账模式。</CardDescription>
      </CardHeader>
      <CardContent class="grid gap-3">
        <div class="flex items-center gap-3">
          <Switch key={switchVersion.value} id="default-ledger-mode" checked={mode.value==='ledger'} disabled={busy.value||!mode.value||!canOperatePage('/settings')}
            onCheckedChange={(checked:boolean)=>void load(checked?'ledger':'loan')} />
          <Label for="default-ledger-mode">{mode.value==='ledger'?'记账模式':mode.value==='loan'?'借款模式':'记账模式开关'}</Label>
        </div>
        {error.value&&<div class="flex items-center gap-2"><p role="alert" class="text-sm text-destructive">{error.value}</p><Button variant="ghost" size="sm" onClick={()=>void load()}>重试</Button></div>}
      </CardContent>
    </Card>
  },
})

const AdminTimeZoneCard = defineComponent({
  setup() {
    const draft = ref<string>()
    const busy = ref(false)
    const error = ref('')
    async function save() {
      if (!draft.value || busy.value || !canOperatePage()) return
      busy.value = true
      error.value = ''
      try {
        const saved = await apiData<{timeZone:string}>('settings/display-time', 'PUT', {timeZone:draft.value})
        setAdminTimeZone(saved.timeZone)
        draft.value = undefined
        ElMessage.success('时间显示时区已保存')
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '保存时区失败'
      } finally { busy.value = false }
    }
    return () => {
      const value = draft.value ?? adminTimeZone.value
      const options = zoneOptions.includes(value) ? zoneOptions : [value, ...zoneOptions]
      return <Card>
        <CardHeader>
          <CardTitle class="text-sm">时间显示时区</CardTitle>
          <CardDescription>适用于所有后台账号的列表、详情和明细导出，使用 24 小时制。统计日和日期筛选按北京时间。</CardDescription>
        </CardHeader>
        <CardContent class="grid gap-4 sm:grid-cols-2">
          <ElSelect aria-label="时间显示时区" modelValue={value} filterable class="min-w-0 w-full"
            disabled={busy.value || !canOperatePage()}
            {...{'onUpdate:modelValue':(next:string)=>{draft.value=next;error.value=''}}}>
            {options.map(zone=><ElOption key={zone} value={zone} label={zone===reportTimeZone?'北京时间（Asia/Shanghai）':zone} />)}
          </ElSelect>
          {error.value && <p class="text-sm text-destructive sm:col-span-2" role="alert">{error.value}</p>}
        </CardContent>
        <CardFooter class="justify-end">
          <Button disabled={busy.value || !canOperatePage() || !draft.value || value===adminTimeZone.value} onClick={save}>保存时区</Button>
        </CardFooter>
      </Card>
    }
  },
})

export const SettingsModule = defineComponent({
  name: "SettingsModule",
  inheritAttrs: false,
  setup() {
    const draft=reactive<Record<string,string|boolean>>({})
    const saving=ref(false)
    const editedHours=ref<{start:string;end:string}>()
    const savedHours = () => {
      const raw = String(systemSettings.hours ?? '')
      const match = raw.trim().match(/^([01]?\d|2[0-3]):([0-5]\d)\s*[-–—~～至]\s*([01]?\d|2[0-3]):([0-5]\d)$/)
      if (match) {
        const start = match[1].padStart(2,'0') + ':' + match[2]
        const end = match[3].padStart(2,'0') + ':' + match[4]
        if (start !== end) return { start, end, legacy: '' }
      }
      return { start: '', end: '', legacy: raw }
    }
    const hours = () => editedHours.value ?? savedHours()
    const changeHours = (key:'start'|'end',value:string) => {
      editedHours.value = { start: hours().start, end: hours().end, [key]: value }
    }
    const change=(key:string,value:string|boolean)=>{draft[key]=value}
    const field=(key:string)=>String(draft[key]??systemSettings[key]??'')
    async function save() {
      if(saving.value)return
      saving.value=true
      try {
        await confirmChange(async reason=>{
          const { hours: _hours, ...otherSettings } = systemSettings
          const otpMinutes=Number(field('otpMinutes')), sessionMinutes=Number(field('sessionMinutes'))
          const data: Record<string, unknown> = {...otherSettings,...draft,otpMinutes,sessionMinutes}
          if(!field('name').trim()||![otpMinutes,sessionMinutes].every(n=>Number.isInteger(n)&&n>0&&n<=1440))
            throw new Error('请输入平台名称和 1–1440 分钟的有效时限')
          if (editedHours.value) {
            const {start,end} = editedHours.value
            if (!!start !== !!end) throw new Error('请同时选择客服开始时间和结束时间')
            if (start && start === end) throw new Error('客服开始时间和结束时间不能相同')
            data.hours = start ? `${start}–${end}` : ''
          }
          const existing = recordData('settings','platform')
          const saved = await apiData<{data:Record<string,unknown>}>(existing ? 'settings/'+existing.id : 'settings', existing ? 'PATCH' : 'POST',
            {code:'platform',title:existing?.title??'平台基础信息',status:existing?.status??'active',data,reason})
          Object.assign(systemSettings,saved.data)
          await refreshAfterWrite('settings')
          editedHours.value=undefined
          Object.keys(draft).forEach(key=>delete draft[key])
        })
      } finally {saving.value=false}
    }
    const countriesState = shallowRef(countryConfigs)

    return () => {
      const countries = countriesState.value
      const {start,end} = hours()
      const legacyHours = savedHours().legacy

      const countryCols: Column<CC>[] = [
        { key: 'name', header: '国家 / 地区', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'code', header: '代码', render: (r) => <span class="font-mono text-xs">{r.code}</span> },
        { key: 'lang', header: '语言' },
        { key: 'currency', header: '币种' },
        { key: 'dateFormat', header: '日期格式', render: (r) => <span class="font-mono text-xs">{r.dateFormat}</span> },
        { key: 'tz', header: '时区' },
        { key: 'products', header: '可用产品', className: 'text-right' },
        {
          key: 'enabled',
          header: '开放',
          render: (r) => configStatus('regions', r),
        },
        { key: 'actions', header: '操作', className: 'text-right', render: r => configActions('regions', r) },
      ]


      return (
        <Tabs defaultValue={canAccessPage("/settings")?"basic":"payment"}>
          <TabsList>
            {canAccessPage("/settings")&&<TabsTrigger value="basic">基础配置</TabsTrigger>}
            {canAccessPage("/settings")&&<TabsTrigger value="region">地区配置</TabsTrigger>}
            {canAccessPage("/payment-settings")&&<TabsTrigger value="payment">支付配置</TabsTrigger>}
          </TabsList>
          {canAccessPage("/settings")&&<TabsContent value="basic" class="flex max-w-3xl flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle class="text-sm">平台基础信息</CardTitle>
                <CardDescription class="text-xs">影响 App 展示、协议与客服联系方式。</CardDescription>
              </CardHeader>
              <CardContent class="grid gap-4 sm:grid-cols-2">
                <Field id="s-name" label="平台名称" defaultValue={field('name')} onChange={(value:string)=>change('name',value)} />
                <Field id="s-hotline" label="客服热线" defaultValue={field('hotline')} onChange={(value:string)=>change('hotline',value)} />
                <Field id="s-email" label="客服邮箱" defaultValue={field('email')} onChange={(value:string)=>change('email',value)} />
                <fieldset class="grid min-w-0 gap-1.5">
                  <legend class="text-sm font-medium">客服时间</legend>
                  <div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-2">
                    {(['start','end'] as const).map(key=>{
                      const label = key==='start'?'开始时间':'结束时间'
                      return <ElTimePicker key={key} id={`s-hours-${key}`} ariaLabel={label} placeholder={label}
                        class={key==='end'?'col-start-3 row-start-1 min-w-0':'col-start-1 row-start-1 min-w-0'}
                        format="HH:mm" valueFormat="HH:mm" modelValue={key==='start'?start:end}
                        style="width:100%" disabled={saving.value||!canOperatePage()}
                        {...{'onUpdate:modelValue':(value:unknown)=>changeHours(key,typeof value==='string'?value:'')}} />
                    })}
                    <span aria-hidden="true" class="col-start-2 row-start-1 text-sm text-muted-foreground">–</span>
                  </div>
                  {start && end && end < start && <p class="text-xs text-muted-foreground">结束时间为次日 {end}</p>}
                  {legacyHours && <p class="text-xs text-muted-foreground">原客服时间：{legacyHours}</p>}
                  {(start || end || (legacyHours && !editedHours.value)) && canOperatePage() &&
                    <Button variant="link" size="xs" class="justify-self-start" disabled={saving.value} onClick={()=>{editedHours.value={start:'',end:''}}}>清空时间</Button>}
                </fieldset>
                <Field id="s-otp" label="验证码有效期（分钟）" defaultValue={field('otpMinutes')} onChange={(value:string)=>change('otpMinutes',value)} />
                <Field id="s-session" label="后台会话超时（分钟）" defaultValue={field('sessionMinutes')} onChange={(value:string)=>change('sessionMinutes',value)} hint="超时后需重新登录" />
                <div class="flex items-center justify-between rounded-md border p-3 sm:col-span-2">
                  <div>
                    <Label for="s-maint">系统维护模式</Label>
                    <p class="text-xs text-muted-foreground">开启后 App 暂停新申请，仅允许还款。</p>
                  </div>
                  <Switch id="s-maint" checked={(draft.maintenance??systemSettings.maintenance) === true} onCheckedChange={(value:boolean)=>change('maintenance',value)} />
                </div>
              </CardContent>
              <CardFooter class="justify-end">
                <Button disabled={saving.value||!canOperatePage()} onClick={save}>保存配置</Button>
              </CardFooter>
            </Card>
            <RealSMSCard />
            <FirstLoanRatesCard />
            <LockCostCard />
            <CreditRulesCard />
            <UserAppModeCard />
            <AdminTimeZoneCard />
          </TabsContent>}
          {canAccessPage("/settings")&&<TabsContent value="region">
            <DataTable columns={countryCols} data={countries} rowKey="code" searchKeys={['name','code','currency']} filters={statusFilter}
              toolbar={canOperatePage() ? <ConfigEditor resource="regions" /> : undefined} />
          </TabsContent>}
          {canAccessPage("/payment-settings")&&<TabsContent value="payment"><PaymentSettings/></TabsContent>}
        </Tabs>
      )
    }
  },
})
