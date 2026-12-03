import { canOperatePage } from '@/lib/admin-auth'
import { defineComponent, reactive, ref, shallowRef } from 'vue'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { confirmChange, countryConfigs, paymentChannels, recordData, refreshAfterWrite, saveRecordData, systemSettings } from '@/lib/page-data'

import { apiData } from '@/lib/admin-auth'

type CC = (typeof countryConfigs)[number]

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
    const change=(key:string,value:string|boolean)=>{draft[key]=value}
    const field=(key:string)=>String(draft[key]??systemSettings[key]??'')
    async function save() {
      if(saving.value)return
      saving.value=true
      try {
        await confirmChange(async reason=>{
          const data={...systemSettings,...draft,otpMinutes:Number(field('otpMinutes')),sessionMinutes:Number(field('sessionMinutes'))}
          if(!field('name').trim()||![data.otpMinutes,data.sessionMinutes].every(n=>Number.isInteger(n)&&n>0&&n<=1440))
            throw new Error('请输入平台名称和 1–1440 分钟的有效时限')
          if(recordData('settings','platform'))await saveRecordData('settings','platform',data,reason)
          else{
            await apiData('settings','POST',{code:'platform',title:'平台基础信息',status:'active',data,reason})
            await refreshAfterWrite('settings')
          }
          Object.keys(draft).forEach(key=>delete draft[key])
        })
      } finally {saving.value=false}
    }
    const countriesState = shallowRef(countryConfigs)
    const channelsState = shallowRef(paymentChannels)

    return () => {
      const countries = countriesState.value
      const channels = channelsState.value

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
          render: (r) => <Switch disabled={!canOperatePage()} checked={r.enabled} aria-label={`开放 ${r.name}`} onCheckedChange={(v: boolean) => confirmChange(reason=>saveRecordData('regions',r.code,{},reason,undefined,v?'active':'disabled'))} />,
        },
      ]

      type PC = (typeof channels)[number]
      const channelCols: Column<PC>[] = [
        { key: 'name', header: '支付渠道', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'type', header: '类型' },
        { key: 'scope', header: '适用业务' },
        { key: 'fee', header: '渠道费率' },
        { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.enabled ? '已启用' : '已停用'} /> },
        {
          key: 'enabled',
          header: '启用',
          render: (r) => <Switch disabled={!canOperatePage()} checked={r.enabled} aria-label={`启用 ${r.name}`} onCheckedChange={(v: boolean) => confirmChange(reason=>saveRecordData('settings',r.code,{},reason,undefined,v?'active':'disabled'))} />,
        },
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
                <Field id="s-hours" label="客服时间" defaultValue={field('hours')} onChange={(value:string)=>change('hours',value)} />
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
            <DataTable columns={countryCols} data={countries} rowKey="code" />
          </TabsContent>
          <TabsContent value="payment">
            <DataTable columns={channelCols} data={channels} rowKey="name" />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
