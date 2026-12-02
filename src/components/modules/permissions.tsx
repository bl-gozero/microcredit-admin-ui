import { defineComponent, ref, shallowRef } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { adminAccount, apiData } from '@/lib/admin-auth'
import { admins, confirmChange, operationLogs, reloadResource, rolePermissionRows, roles, runRecordAction } from '@/lib/page-data'

const adminRoles = [
  ['operations', '运营管理员'],
  ['reviewer', '认证审核员'],
  ['finance', '财务人员'],
] as const

const CreateAdminDialog = defineComponent({
  props: { disabled: Boolean },
  emits: { created: () => true },
  setup(props, { emit }) {
    const blank = () => ({ username: '', password: '', confirmation: '', role: '', reason: '' })
    const form = ref(blank())
    const open = ref(false)
    const saving = ref(false)
    const error = ref('')

    function setOpen(value: boolean) {
      if (saving.value || (value && props.disabled)) return
      open.value = value
      if (!value) {
        form.value = blank()
        error.value = ''
      }
    }

    async function save(event: Event) {
      event.preventDefault()
      if (saving.value) return
      const { password, confirmation, role } = form.value
      const username = form.value.username.trim().toLowerCase()
      const reason = form.value.reason.trim()
      const bytes = new TextEncoder().encode(password).length
      if (!/^[a-z0-9_]{3,32}$/.test(username)) { error.value = '账号须为 3–32 位字母、数字或下划线'; return }
      if (bytes < 7 || bytes > 20) { error.value = '初始密码须为 7–20 字节'; return }
      if (password !== confirmation) { error.value = '两次输入的密码不一致'; return }
      if (!adminRoles.some(([id]) => id === role) || !reason || Array.from(reason).length > 500) {
        error.value = '请选择岗位并填写操作原因（最多 500 字）'
        return
      }
      saving.value = true
      error.value = ''
      try {
        await apiData('demo-admins', 'POST', { username, password, role, reason })
      } catch (e) {
        error.value = e instanceof Error ? e.message : '创建失败，请重试'
        return
      } finally { saving.value = false }
      setOpen(false)
      emit('created')
    }

    return () => <Dialog open={open.value} onOpenChange={setOpen}>
      <DialogTrigger render={<Button disabled={props.disabled} />}><Plus data-icon="inline-start" /> 新增管理员</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新增管理员</DialogTitle>
          <DialogDescription>为管理员设置登录账号、初始密码和岗位。</DialogDescription>
        </DialogHeader>
        <form class="grid gap-3" onSubmit={save}>
          {error.value && <p class="text-sm text-destructive" role="alert">{error.value}</p>}
          {([['username','登录账号',32],['password','初始密码',20],['confirmation','确认密码',20]] as const).map(([key,label,maxlength]) =>
            <div key={key} class="grid gap-1.5">
              <Label for={'create-admin-'+key}>{label}</Label>
              <Input id={'create-admin-'+key} type={key==='username'?'text':'password'}
                autocomplete={key==='username'?'off':'new-password'} maxlength={maxlength} disabled={saving.value}
                value={form.value[key]} onValueChange={(value:string)=>{form.value[key]=value}} />
            </div>
          )}
          <div class="grid gap-1.5">
            <Label for="create-admin-role">岗位</Label>
            <select id="create-admin-role" class="h-9 rounded-md border bg-background px-2 text-sm"
              disabled={saving.value} v-model={form.value.role}>
              <option value="">请选择岗位</option>
              {adminRoles.map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div class="grid gap-1.5">
            <Label for="create-admin-reason">操作原因</Label>
            <Textarea id="create-admin-reason" maxlength={500} disabled={saving.value}
              value={form.value.reason} onValueChange={(value:string)=>{form.value.reason=value}} />
          </div>
          <DialogFooter>
            <Button nativeType="button" variant="outline" disabled={saving.value} onClick={()=>setOpen(false)}>取消</Button>
            <Button nativeType="submit" disabled={saving.value}>{saving.value?'正在创建':'确认创建'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  },
})

type Ad = (typeof admins)[number]
type Log = (typeof operationLogs)[number]

const logExportCols: Column<Log>[] = [
  { key: 'id', header: '日志编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'operator', header: '操作人' },
  { key: 'time', header: '操作时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.time}</span> },
  { key: 'module', header: '操作模块' },
  { key: 'content', header: '操作内容', render: (r) => <span class="font-medium">{r.content}</span> },
  { key: 'before', header: '操作前' },
  { key: 'after', header: '操作后' },
  { key: 'ip', header: 'IP', render: (r) => <span class="font-mono text-xs">{r.ip}</span> },
  { key: 'device', header: '设备' },
  { key: 'result', header: '结果', render: (r) => <StatusBadge status={r.result} /> },
]

function snapshotText(value: unknown) {
  if (value == null || value === '') return '—'
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2)
}

const logCols: Column<Log>[] = [
  ...logExportCols.filter(column => column.key !== 'before' && column.key !== 'after'),
  {
    key: 'actions',
    header: '操作',
    className: 'text-right',
    render: log => (
      <Dialog>
        <DialogTrigger render={<Button variant="link" size="sm" class="h-auto p-0" />}>详情</DialogTrigger>
        <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>操作日志详情</DialogTitle>
            <DialogDescription>查看这次操作的记录和变更内容。</DialogDescription>
          </DialogHeader>
          <dl class="grid gap-3 text-sm sm:grid-cols-2">
            {[
              ['日志编号', log.id], ['操作人', log.operator], ['操作时间', log.time],
              ['操作模块', log.module], ['关联业务编号', log.businessId], ['结果', log.result],
              ['IP', log.ip], ['设备', log.device], ['操作内容', log.content],
            ].map(([label, value]) => (
              <div key={label} class={label === '操作内容' ? 'sm:col-span-2' : undefined}>
                <dt class="text-muted-foreground">{label}</dt>
                <dd class="whitespace-pre-wrap break-words">{value || '—'}</dd>
              </div>
            ))}
          </dl>
          {[
            {label:'操作前', value:log.beforeSnapshot},
            {label:'操作后', value:log.afterSnapshot},
          ].map(({label,value}) => (
            <section key={label} class="min-w-0 space-y-1.5">
              <h3 class="text-sm font-medium">{label}</h3>
              <pre class="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md border bg-muted/30 p-3 text-xs">{snapshotText(value)}</pre>
            </section>
          ))}
        </DialogContent>
      </Dialog>
    ),
  },
]

const RoleMatrix = defineComponent({
  name: "RoleMatrix",
  inheritAttrs: false,
  setup() {
    return () => {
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
                  {r.id==='superadmin' && <span>全部模块权限</span>}
                  {rolePermissionRows(r.id).map(permission=>(
                    <Label key={permission.code} class="font-normal">
                      <Checkbox checked={permission.status==='active'} onCheckedChange={(value:boolean)=>
                        confirmChange(reason=>runRecordAction('permissions',permission.code,'status',reason,{status:value?'active':'disabled'}))} />
                      {permission.title} · {permission.data.action==='write'?'写入':'读取'}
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
    const refreshFailed = ref(false)
    const refreshing = ref(false)
    const setRows = (next: typeof rowsState.value | ((previous: typeof rowsState.value) => typeof rowsState.value)) => {
      rowsState.value = typeof next === "function" ? next(rowsState.value) : next
    }
    async function refresh() {
      if (refreshing.value) return
      refreshing.value = true
      const results = await Promise.allSettled([
        reloadResource('admins').then(async () => {
          setRows(admins)
          await reloadResource('roles')
        }),
        reloadResource('audit'),
      ])
      refreshFailed.value = results.some(result => result.status === 'rejected')
      refreshing.value = false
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
                onConfirm={async (reason:string) => {await runRecordAction('admins',r.id,'status',reason,{status:r.status==='正常'?'disabled':'active'}); await refresh()}}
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
            {adminAccount.value?.username === 'admin' && <CreateAdminDialog disabled={refreshing.value} onCreated={()=>{
              ElMessage.success('管理员已创建')
              void refresh()
            }} />}
          </div>
          {refreshFailed.value && <div role="alert" class="flex items-center gap-2 text-sm">
            <span>管理员已创建，部分列表刷新失败。</span>
            <Button variant="link" disabled={refreshing.value} onClick={refresh}>重试刷新</Button>
          </div>}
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
              exportColumns={logExportCols}
              searchKeys={['operator', 'content']}
              filters={[{ key: 'module', label: '模块', options: ['用户管理', '身份认证', '贷款产品', '逾期管理', '放款管理', '权限管理'] }]}
            />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
