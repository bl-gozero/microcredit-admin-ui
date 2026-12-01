import { defineComponent, shallowRef } from 'vue'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { PERMISSION_TYPES, admins, operationLogs, roles } from '@/lib/mock-data'

type Ad = (typeof admins)[number]
type Log = (typeof operationLogs)[number]

const logCols: Column<Log>[] = [
  { key: 'id', header: '日志编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'operator', header: '操作人' },
  { key: 'time', header: '操作时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.time}</span> },
  { key: 'module', header: '操作模块' },
  { key: 'content', header: '操作内容', render: (r) => <span class="font-medium">{r.content}</span> },
  { key: 'before', header: '操作前', render: (r) => <span class="text-xs text-muted-foreground">{r.before}</span> },
  { key: 'after', header: '操作后', render: (r) => <span class="text-xs">{r.after}</span> },
  { key: 'ip', header: 'IP', render: (r) => <span class="font-mono text-xs">{r.ip}</span> },
  { key: 'device', header: '设备' },
  { key: 'result', header: '结果', render: (r) => <StatusBadge status={r.result} /> },
]

const RoleMatrix = defineComponent({
  name: "RoleMatrix",
  inheritAttrs: false,
  setup() {
    const stateState = shallowRef((() => Object.fromEntries(roles.map((r) => [r.name, new Set(r.perms)])))())
    const setState = (next: typeof stateState.value | ((previous: typeof stateState.value) => typeof stateState.value)) => {
      stateState.value = typeof next === "function" ? next(stateState.value) : next
    }

    return () => {
      const state = stateState.value
      const toggle = (role: string, perm: string, v: boolean) =>
        setState((p) => {
          const next = new Set(p[role])
          if (v) next.add(perm)
          else next.delete(perm)
          return { ...p, [role]: next }
        })
      return (
        <div class="grid gap-3 md:grid-cols-2">
          {roles.map((r) => (
            <Card key={r.name}>
              <CardHeader>
                <CardTitle class="flex items-center justify-between text-sm">
                  {r.name}
                  <span class="text-xs font-normal text-muted-foreground">{r.members} 名成员</span>
                </CardTitle>
                <CardDescription class="text-xs">{r.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <fieldset class="grid grid-cols-2 gap-2">
                  <legend class="sr-only">{r.name} 权限</legend>
                  {PERMISSION_TYPES.map((p) => (
                    <Label key={p} class="font-normal">
                      <Checkbox checked={state[r.name].has(p)} disabled={r.name === '超级管理员'} onCheckedChange={(v: boolean) => toggle(r.name, p, v === true)} />
                      {p}
                    </Label>
                  ))}
                </fieldset>
              </CardContent>
            </Card>
          ))}
        </div>
      )
    }
  },
})

export const PermissionsModule = defineComponent({
  name: "PermissionsModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(admins)
    const setRows = (next: typeof rowsState.value | ((previous: typeof rowsState.value) => typeof rowsState.value)) => {
      rowsState.value = typeof next === "function" ? next(rowsState.value) : next
    }

    return () => {
      const rows = rowsState.value
      const adminCols: Column<Ad>[] = [
        { key: 'id', header: '编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'name', header: '姓名', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'account', header: '登录账号', render: (r) => <span class="font-mono text-xs">{r.account}</span> },
        { key: 'role', header: '角色' },
        { key: 'lastLogin', header: '最近登录', render: (r) => <span class="tabular-nums text-muted-foreground">{r.lastLogin}</span> },
        { key: 'ip', header: '登录 IP', render: (r) => <span class="font-mono text-xs">{r.ip}</span> },
        { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) =>
            r.role === '超级管理员' ? (
              <span class="text-xs text-muted-foreground">—</span>
            ) : (
              <ActionDialog
                trigger={
                  <Button variant="link" size="sm" class={r.status === '正常' ? 'h-auto p-0 text-destructive' : 'h-auto p-0'}>
                    {r.status === '正常' ? '停用' : '启用'}
                  </Button>
                }
                title={`${r.status === '正常' ? '停用' : '启用'}管理员 ${r.name}`}
                requireReason
                destructive={r.status === '正常'}
                onConfirm={() => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, status: x.status === '正常' ? '已停用' : '正常' } : x)))}
              />
            ),
        },
      ]
      return (
        <Tabs defaultValue="admins">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="admins">管理员</TabsTrigger>
              <TabsTrigger value="roles">角色与权限</TabsTrigger>
              <TabsTrigger value="logs">操作日志</TabsTrigger>
            </TabsList>
            <Button>
              <Plus data-icon="inline-start" /> 新增管理员
            </Button>
          </div>
          <TabsContent value="admins">
            <DataTable columns={adminCols} data={rows} rowKey="id" searchKeys={['name', 'account']} filters={[{ key: 'role', label: '角色', options: roles.map((r) => r.name) }]} />
          </TabsContent>
          <TabsContent value="roles">
            <RoleMatrix />
          </TabsContent>
          <TabsContent value="logs">
            <DataTable
              columns={logCols}
              data={operationLogs}
              rowKey="id"
              exportName="操作日志"
              searchKeys={['operator', 'content']}
              filters={[{ key: 'module', label: '模块', options: ['用户管理', '身份认证', '贷款产品', '逾期管理', '放款管理', '权限管理'] }]}
            />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
