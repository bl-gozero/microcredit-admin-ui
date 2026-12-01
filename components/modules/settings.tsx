'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { StatusBadge } from '@/components/admin/shared'
import { countryConfigs } from '@/lib/mock-data'

type CC = (typeof countryConfigs)[number]

const PAYMENT_CHANNELS = [
  { name: 'GCash', type: '电子钱包', scope: '放款 / 还款', fee: '1.5%', enabled: true },
  { name: 'Maya', type: '电子钱包', scope: '放款 / 还款', fee: '1.5%', enabled: true },
  { name: '7-Eleven', type: '线下便利店', scope: '还款', fee: '₱15 / 笔', enabled: true },
  { name: '银行转账', type: '银行卡', scope: '放款 / 还款', fee: '₱10 / 笔', enabled: true },
  { name: 'Coins.ph', type: '电子钱包', scope: '还款', fee: '1.2%', enabled: false },
]

function Field({ id, label, defaultValue, hint }: { id: string; label: string; defaultValue: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} defaultValue={defaultValue} />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

export function SettingsModule() {
  const [countries, setCountries] = useState(countryConfigs)
  const [channels, setChannels] = useState(PAYMENT_CHANNELS)

  const countryCols: Column<CC>[] = [
    { key: 'name', header: '国家 / 地区', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'code', header: '代码', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
    { key: 'lang', header: '语言' },
    { key: 'currency', header: '币种' },
    { key: 'dateFormat', header: '日期格式', render: (r) => <span className="font-mono text-xs">{r.dateFormat}</span> },
    { key: 'tz', header: '时区' },
    { key: 'products', header: '可用产品', className: 'text-right' },
    {
      key: 'enabled',
      header: '开放',
      render: (r) => <Switch checked={r.enabled} aria-label={`开放 ${r.name}`} onCheckedChange={(v) => setCountries((p) => p.map((x) => (x.code === r.code ? { ...x, enabled: v } : x)))} />,
    },
  ]

  type PC = (typeof channels)[number]
  const channelCols: Column<PC>[] = [
    { key: 'name', header: '支付渠道', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'type', header: '类型' },
    { key: 'scope', header: '适用业务' },
    { key: 'fee', header: '渠道费率' },
    { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.enabled ? '已启用' : '已停用'} /> },
    {
      key: 'enabled',
      header: '启用',
      render: (r) => <Switch checked={r.enabled} aria-label={`启用 ${r.name}`} onCheckedChange={(v) => setChannels((p) => p.map((x) => (x.name === r.name ? { ...x, enabled: v } : x)))} />,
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
        <Card className="max-w-3xl">
          <CardHeader>
            <CardTitle className="text-sm">平台基础信息</CardTitle>
            <CardDescription className="text-xs">影响 App 展示、协议与客服联系方式。</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field id="s-name" label="平台名称" defaultValue="QuickLoan" />
            <Field id="s-hotline" label="客服热线" defaultValue="+63 2 8888 0000" />
            <Field id="s-email" label="客服邮箱" defaultValue="support@quickloan.ph" />
            <Field id="s-hours" label="客服时间" defaultValue="每日 08:00 – 22:00" />
            <Field id="s-otp" label="验证码有效期（分钟）" defaultValue="5" />
            <Field id="s-session" label="后台会话超时（分钟）" defaultValue="30" hint="超时后需重新登录" />
            <div className="flex items-center justify-between rounded-md border p-3 sm:col-span-2">
              <div>
                <Label htmlFor="s-maint">系统维护模式</Label>
                <p className="text-xs text-muted-foreground">开启后 App 暂停新申请，仅允许还款。</p>
              </div>
              <Switch id="s-maint" />
            </div>
          </CardContent>
          <CardFooter className="justify-end">
            <Button>保存配置</Button>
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
