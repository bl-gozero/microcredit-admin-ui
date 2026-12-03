import { defineComponent, ref, shallowRef } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { RoleDialog } from './role-dialog'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { adminAccount, apiData } from '@/lib/admin-auth'
import { admins, operationLogs, recordData, reloadResource, roles, runRecordAction } from '@/lib/page-data'

const adminRoles = () => roles.filter(role=>role.id!=='superadmin').map(role=>[role.id,role.name] as const)

const AdminDialog = defineComponent({
  props: { disabled: Boolean, editing: Object as () => Ad },
  emits: { created: () => true },
  setup(props, { emit }) {
    const blank = () => ({ username: props.editing?.account ?? '', password: '', confirmation: '',
      role: adminRoles().find(([,label])=>label===props.editing?.role)?.[0] ?? '', reason: '' })
    const form = ref(blank())
    const open = ref(false)
    const saving = ref(false)
    const error = ref('')

    function setOpen(value: boolean) {
      if (saving.value || (value && props.disabled)) return
      open.value = value
      form.value = blank()
      if (!value) {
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
      if ((!props.editing || password) && (bytes < 7 || bytes > 20)) { error.value = '密码须为 7–20 字节'; return }
      if (password !== confirmation) { error.value = '两次输入的密码不一致'; return }
      if (!adminRoles().some(([id]) => id === role) || !reason || Array.from(reason).length > 500) {
        error.value = '请选择岗位并填写操作原因（最多 500 字）'
        return
      }
      if (props.editing && !password && adminRoles().find(([id])=>id===role)?.[1]===props.editing.role) {
        error.value = '请修改岗位或填写新密码'
        return
      }
      saving.value = true
      error.value = ''
      try {
        if (props.editing) {
          const row = recordData('admins',props.editing.id)
          if (!row) throw new Error('管理员记录不存在，请刷新列表')
          await apiData('admins/'+row.id,'PATCH',{role,reason,...(password ? {password} : {})})
        } else {
          await apiData('demo-admins', 'POST', { username, password, role, reason })
        }
      } catch (e) {
        error.value = e instanceof Error ? e.message : '保存失败，请重试'
        return
      } finally { saving.value = false }
      setOpen(false)
      emit('created')
    }

    return () => <Dialog open={open.value} onOpenChange={setOpen}>
      {props.editing
        ? <DialogTrigger render={<Button variant="link" size="sm" class="h-auto p-0" disabled={props.disabled}/>}>编辑</DialogTrigger>
        : <DialogTrigger render={<Button disabled={props.disabled} />}><Plus data-icon="inline-start" /> 新增管理员</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{props.editing?'编辑管理员':'新增管理员'}</DialogTitle>
          <DialogDescription>{props.editing?'可修改岗位。新密码和确认密码均留空时保留原密码。':'为管理员设置登录账号、初始密码和岗位。'}</DialogDescription>
        </DialogHeader>
        <form class="grid gap-3" onSubmit={save}>
          {error.value && <p class="text-sm text-destructive" role="alert">{error.value}</p>}
          {([['username','登录账号',32],['password','初始密码',20],['confirmation','确认密码',20]] as const).map(([key,label,maxlength]) =>
            <div key={key} class="grid gap-1.5">
              <Label for={'create-admin-'+key}>{props.editing&&key==='password'?'新密码':label}</Label>
              <Input id={'create-admin-'+key} type={key==='username'?'text':'password'}
                autocomplete={key==='username'?'off':'new-password'} maxlength={maxlength} disabled={saving.value} readonly={!!props.editing&&key==='username'}
                value={form.value[key]} onValueChange={(value:string)=>{form.value[key]=value}} />
            </div>
          )}
          <div class="grid gap-1.5">
            <Label for="create-admin-role">岗位</Label>
            <select id="create-admin-role" class="h-9 rounded-md border bg-background px-2 text-sm"
              disabled={saving.value} v-model={form.value.role}>
              <option value="">请选择岗位</option>
              {adminRoles().map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div class="grid gap-1.5">
            <Label for="create-admin-reason">操作原因</Label>
            <Textarea id="create-admin-reason" maxlength={500} disabled={saving.value}
              value={form.value.reason} onValueChange={(value:string)=>{form.value.reason=value}} />
          </div>
          <DialogFooter>
            <Button nativeType="button" variant="outline" disabled={saving.value} onClick={()=>setOpen(false)}>取消</Button>
            <Button nativeType="submit" disabled={saving.value}>{saving.value?'正在保存':props.editing?'保存修改':'确认创建'}</Button>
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

export const PermissionsModule = defineComponent({
  name: "PermissionsModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(admins)
    const refreshFailed = ref(false)
    const refreshing = ref(false)
    const tab = ref('admins')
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
            r.role === '超级管理员' || r.account === 'admin' || adminAccount.value?.username !== 'admin' ? (
              <span class="text-xs text-muted-foreground">—</span>
            ) : (
              <div class="flex justify-end gap-3">
              <AdminDialog editing={r} disabled={refreshing.value} onCreated={()=>{ElMessage.success('管理员已更新'); void refresh()}} />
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
              </div>
            ),
        },
      ]
      return (
        <Tabs modelValue={tab.value} {...{'onUpdate:modelValue':(value:string)=>{tab.value=value}}}>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="admins">管理员</TabsTrigger>
              <TabsTrigger value="roles">角色与权限</TabsTrigger>
              <TabsTrigger value="logs">操作日志</TabsTrigger>
            </TabsList>
            {tab.value==='admins' && adminAccount.value?.username === 'admin' && <AdminDialog disabled={refreshing.value} onCreated={()=>{
              ElMessage.success('管理员已创建')
              void refresh()
            }} />}
            {tab.value==='roles' && adminAccount.value?.username==='admin' && <RoleDialog disabled={refreshing.value} onSaved={refresh} />}
          </div>
          {refreshFailed.value && <div role="alert" class="flex items-center gap-2 text-sm">
            <span>管理员操作已保存，部分列表刷新失败。</span>
            <Button variant="link" disabled={refreshing.value} onClick={refresh}>重试刷新</Button>
          </div>}
          <TabsContent value="admins">
            <DataTable columns={adminCols} data={rows} rowKey="id" searchKeys={['name', 'account']} filters={[{ key: 'role', label: '角色', options: roles.map((r) => r.name) }]} />
          </TabsContent>
          <TabsContent value="roles">
            <div class="grid gap-3 md:grid-cols-2">{roles.map(role=><Card key={role.id}><CardHeader><CardTitle>{role.name}</CardTitle><CardDescription>{role.members} 名成员</CardDescription></CardHeader><CardContent>{role.id==='superadmin'?<span>全部页面权限</span>:<RoleDialog role={role} disabled={refreshing.value} onSaved={refresh}/>}</CardContent></Card>)}</div>
          </TabsContent>
          <TabsContent value="logs">
            <DataTable
              columns={logCols}
              data={operationLogs}
              rowKey="id"
              exportName="操作日志"
              exportColumns={logExportCols}
              searchKeys={['operator', 'content']}
              numericSearchKey="id"
              searchPlaceholder="日志编号 / 操作人 / 操作内容"
              filters={[{ key: 'module', label: '模块', options: ['用户管理', '身份认证', '贷款产品', '逾期管理', '放款管理', '权限管理'] }]}
            />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
