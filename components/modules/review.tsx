'use client'

import { useMemo, useState } from 'react'
import { Plus, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { Notice, StatusBadge } from '@/components/admin/shared'
import { phoneModels } from '@/lib/mock-data'
import { money } from '@/lib/format'

type PM = (typeof phoneModels)[number]

function Simulator({ models }: { models: PM[] }) {
  const [modelId, setModelId] = useState(models[0].id)
  const [amount, setAmount] = useState(2000)
  const m = models.find((x) => x.id === modelId)!
  const pass = m.status === '已启用' && amount <= m.limit
  return (
    <Card className="h-fit">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Smartphone className="size-4" aria-hidden="true" /> 自动额度评估模拟
        </CardTitle>
        <CardDescription className="text-xs">系统根据用户设备型号匹配型号库，自动给出可借额度。</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sim-model">用户设备型号</Label>
          <select id="sim-model" value={modelId} onChange={(e) => setModelId(e.target.value)} className="h-9 rounded-md border bg-background px-2 text-sm">
            {models.map((x) => (
              <option key={x.id} value={x.id}>
                {x.brand} {x.model}（{x.storage}）
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sim-amount">申请金额</Label>
          <input id="sim-amount" type="number" min={0} step={100} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="h-9 rounded-md border bg-background px-2 tabular-nums" />
        </div>
        <dl className="grid grid-cols-2 gap-2 rounded-md bg-muted/60 p-3">
          <dt className="text-muted-foreground">型号库额度</dt>
          <dd className="text-right font-medium tabular-nums">{money(m.limit)}</dd>
          <dt className="text-muted-foreground">型号状态</dt>
          <dd className="text-right">
            <StatusBadge status={m.status} />
          </dd>
          <dt className="text-muted-foreground">评估结果</dt>
          <dd className="text-right">
            <StatusBadge status={pass ? '审核通过' : '审核未通过'} />
          </dd>
        </dl>
        {!pass ? <Notice tone="danger">{m.status !== '已启用' ? '该型号已停用，不支持借款。' : `申请金额超过型号额度，建议额度 ${money(m.limit)}。`}</Notice> : null}
      </CardContent>
    </Card>
  )
}

export function ReviewModule() {
  const [rows, setRows] = useState(phoneModels)
  const brands = useMemo(() => [...new Set(phoneModels.map((p) => p.brand))], [])

  const columns: Column<PM>[] = [
    { key: 'id', header: '型号编号', render: (r) => <span className="font-mono text-xs">{r.id}</span> },
    { key: 'brand', header: '品牌' },
    { key: 'model', header: '型号', render: (r) => <span className="font-medium">{r.model}</span> },
    { key: 'year', header: '上市年份' },
    { key: 'storage', header: '存储' },
    { key: 'limit', header: '可借额度', className: 'text-right', render: (r) => <span className="tabular-nums">{money(r.limit)}</span> },
    { key: 'matched', header: '匹配用户数', className: 'text-right', render: (r) => <span className="tabular-nums">{r.matched}</span> },
    { key: 'updatedAt', header: '更新时间', render: (r) => <span className="tabular-nums text-muted-foreground">{r.updatedAt}</span> },
    {
      key: 'status',
      header: '启用',
      render: (r) => (
        <Switch
          checked={r.status === '已启用'}
          aria-label={`启用型号 ${r.model}`}
          onCheckedChange={(v) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, status: v ? '已启用' : '已停用' } : x)))}
        />
      ),
    },
  ]

  return (
    <Tabs defaultValue="models">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TabsList>
          <TabsTrigger value="models">手机型号库</TabsTrigger>
          <TabsTrigger value="simulate">额度评估模拟</TabsTrigger>
        </TabsList>
        <Button>
          <Plus data-icon="inline-start" /> 新增型号
        </Button>
      </div>
      <TabsContent value="models">
        <DataTable
          columns={columns}
          data={rows}
          rowKey="id"
          exportName="手机型号库"
          searchKeys={['model', 'brand', 'id']}
          searchPlaceholder="品牌 / 型号"
          filters={[{ key: 'brand', label: '品牌', options: brands }]}
        />
      </TabsContent>
      <TabsContent value="simulate" className="grid gap-4 lg:grid-cols-[400px_1fr]">
        <Simulator models={rows} />
        <Notice>
          审核规则：贷款审核由系统根据手机型号库自动完成。用户设备型号在库且已启用、申请金额不超过型号额度时自动通过；型号不在库时命中风险规则「手机型号不在型号库」并转人工复核。
        </Notice>
      </TabsContent>
    </Tabs>
  )
}
