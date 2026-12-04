import { canOperatePage } from '@/lib/admin-auth'
import { defineComponent, reactive, ref, shallowRef } from 'vue'
import { ElTimePicker } from 'element-plus'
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
import { confirmChange, countryConfigs, paymentChannels, recordData, refreshAfterWrite, saveSystemConfig, systemSettings } from '@/lib/page-data'

import { apiData } from '@/lib/admin-auth'

type CC = (typeof countryConfigs)[number]
type PC = (typeof paymentChannels)[number]
type ConfigResource = 'regions' | 'payment-channels'

const configFields = {
  regions: [['lang', '语言'], ['currency', '币种'], ['dateFormat', '日期格式'], ['tz', '时区']],
  'payment-channels': [['type', '类型'], ['scope', '适用业务'], ['fee', '渠道费率']],
} as const
const configLabel = { regions: '地区', 'payment-channels': '支付渠道' }
const statusFilter = [{ key: 'enabled', label: '状态', options: [{ value: 'true', label: '已启用' }, { value: 'false', label: '已停用' }] }]

const ConfigEditor = defineComponent({
  props: { resource: { type: String as () => ConfigResource, required: true }, row: Object as () => CC | PC },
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
      confirmLabel="保存" requireReason onConfirm={save}
    >
      <div class="grid gap-3">
        {input('name', `${configLabel[props.resource]}名称`, 160)}
        {props.resource === 'regions' && input('code', '地区代码', 2, !!props.row)}
        {configFields[props.resource].map(([key, label]) => <div key={key}>{input(key, label, 80)}</div>)}
      </div>
    </ActionDialog>
  },
})

function configPath(resource: ConfigResource, row: CC | PC) {
  const record = recordData(resource, row.code)
  if (!record) throw new Error('配置不存在，请刷新列表')
  return `${resource}/${record.id}`
}

function configStatus(resource: ConfigResource, row: CC | PC) {
  const action = row.enabled ? '停用' : '启用'
  if (!canOperatePage()) return <Switch checked={row.enabled} disabled aria-label={`配置状态 ${row.name}`} />
  return <ActionDialog
    trigger={<button type="button" role="switch" aria-checked={row.enabled} aria-label={`${action} ${row.name}`}
      class={`size-4 rounded border text-xs leading-none focus-visible:ring-2 ${row.enabled ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>
      {row.enabled ? '✓' : ''}
    </button>}
    title={`确认${action}「${row.name}」`} requireReason
    onConfirm={(reason:string) => saveSystemConfig(resource, configPath(resource, row)+'/status', 'POST', { reason, status: row.enabled ? 'disabled' : 'active' })}
  />
}

function configActions(resource: ConfigResource, row: CC | PC) {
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
        confirmLabel="删除" destructive requireReason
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
    const channelsState = shallowRef(paymentChannels)

    return () => {
      const countries = countriesState.value
      const channels = channelsState.value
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

      const channelCols: Column<PC>[] = [
        { key: 'name', header: '支付渠道', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'type', header: '类型' },
        { key: 'scope', header: '适用业务' },
        { key: 'fee', header: '渠道费率' },
        { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.enabled ? '已启用' : '已停用'} /> },
        {
          key: 'enabled',
          header: '启用',
          render: (r) => configStatus('payment-channels', r),
        },
        { key: 'actions', header: '操作', className: 'text-right', render: r => configActions('payment-channels', r) },
      ]

      return (
        <Tabs defaultValue="basic">
          <TabsList>
            <TabsTrigger value="basic">基础配置</TabsTrigger>
            <TabsTrigger value="region">地区配置</TabsTrigger>
            <TabsTrigger value="payment">支付配置</TabsTrigger>
          </TabsList>
          <TabsContent value="basic">
            <Card class="max-w-3xl">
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
          </TabsContent>
          <TabsContent value="region">
            <DataTable columns={countryCols} data={countries} rowKey="code" searchKeys={['name','code','currency']} filters={statusFilter}
              toolbar={canOperatePage() ? <ConfigEditor resource="regions" /> : undefined} />
          </TabsContent>
          <TabsContent value="payment">
            <DataTable columns={channelCols} data={channels} rowKey="id" searchKeys={['name','code','type','scope']} filters={statusFilter}
              toolbar={canOperatePage() ? <ConfigEditor resource="payment-channels" /> : undefined} />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
