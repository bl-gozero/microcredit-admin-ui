import { defineComponent, onBeforeUnmount, reactive, ref, shallowRef } from 'vue'
import { Plus, Send } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { ElMessage, ElOption, ElSelect } from 'element-plus'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { messageRecords, messageTemplates, recordData, refreshAfterWrite, refreshWrittenResources } from '@/lib/page-data'

import { apiData, canOperatePage } from '@/lib/admin-auth'

type MT = (typeof messageTemplates)[number]
type MR = (typeof messageRecords)[number]
type MessageRecipient = { id: number; phone: string }
const maxRecipients = 100

const MessageTemplateEditor = defineComponent({
  props: { template: Object as () => MT },
  setup(props) {
    const form = reactive({ name: '', event: '', content: '', notificationTitle: '{stage}', channels: ['inbox'] as string[] })
    const events = ref<{key:string;label:string}[]>([])
    const availability = ref<{sms:Record<string,boolean>;push:boolean}>({sms:{},push:false})
    const channelChoices = [{key:"inbox",label:"站内信"},{key:"sms",label:"短信"},{key:"push",label:"系统通知"}]
    const eventsError = ref('')
    function reset() {
      const row = props.template && recordData('message-templates', props.template.id)
      Object.assign(form, {
        name: row?.title ?? '',
        event: String(row?.data.event ?? ''),
        notificationTitle: String(row?.data.notificationTitle ?? '{stage}'),
        channels: Array.isArray(row?.data.channels) ? [...row.data.channels] : ['inbox'],
        content: String(row?.data.content ?? ''),
      })
      eventsError.value = ''
      void apiData<{sms:Record<string,boolean>;push:boolean}>('message-templates/channels').then(value => { availability.value = value }).catch(() => { availability.value = {sms:{},push:false} })
      void apiData<{key:string;label:string}[]>('message-templates/events').then(value => { events.value = value }).catch(() => { eventsError.value = '加载业务事件失败，请重新打开重试' })
    }
    async function save(reason: string) {
      const { name, event, content } = form
      if (![name, event, content].every(value => value.trim())) {
        throw new Error('请填写模板名称、业务事件和正文')
      }
      if (!form.channels.length) throw new Error("请选择至少一种发送方式")
      const path = props.template ? 'message-templates/' + props.template.id : 'message-templates'
      await apiData(path, props.template ? 'PATCH' : 'POST', {
        title: name, data: { event, content, channels: form.channels, ...(event === "repayment_reminder" ? { notificationTitle: form.notificationTitle } : {}) }, reason,
      })
      void refreshAfterWrite('message-templates')
    }
    return () => (
      <ActionDialog
        trigger={props.template
          ? <Button variant="ghost" size="sm" onClick={reset}>编辑</Button>
          : <Button size="sm" onClick={reset}><Plus data-icon="inline-start" />新增模板</Button>}
        title={props.template ? '编辑消息模板' : '新增消息模板'}
        description={props.template ? '修改模板内容，保留当前启停状态。' : '新模板保存后默认停用。'}
         confirmLabel="保存" onConfirm={save}
      >
        <div class="grid gap-3">
          <Label class="grid gap-1.5">模板名称<Input maxlength={160} value={form.name} onValueChange={(v:string) => { form.name = v }} /></Label>
          <Label class="grid gap-1.5">业务事件
            <select class="h-9 rounded-md border bg-background px-3" value={form.event}
              onChange={(event: Event) => { form.event = (event.target as HTMLSelectElement).value }}>
              <option value="">请选择</option>
              {events.value.map(event => <option key={event.key} value={event.key}>{event.label}</option>)}
            </select>
          </Label>
          {eventsError.value && <p role="alert">{eventsError.value}</p>}
          <fieldset class="grid gap-2">
            <legend>发送方式</legend>
            {channelChoices.map(channel => <label key={channel.key} class="flex items-center gap-2">
              <input type="checkbox" checked={form.channels.includes(channel.key)} onChange={(event: Event) => {
                if ((event.target as HTMLInputElement).checked) form.channels = [...form.channels, channel.key]
                else form.channels = form.channels.filter(value => value !== channel.key)
              }} />
              {channel.label}
              {((channel.key === 'sms' && !availability.value.sms[form.event]) || (channel.key === 'push' && !availability.value.push))
                && <span class="text-muted-foreground">未配置</span>}
            </label>)}
          </fieldset>
          {form.event === 'repayment_reminder' && <Label class="grid gap-1.5">提醒标题
            <Input maxlength={160} value={form.notificationTitle} onValueChange={(value: string) => { form.notificationTitle = value }} />
            <span class="text-muted-foreground">{'{stage}'} 会替换为对应阶段的名称。</span>
          </Label>}
          <Label class="grid gap-1.5">正文<Textarea rows={4} maxlength={2000} value={form.content} onValueChange={(v:string) => { form.content = v }} /></Label>
        </div>
      </ActionDialog>
    )
  },
})

const messageTypes = shallowRef<{id:number;zh:string}[]>([])
function removeMessage(id:string, scope:'batch'|'single', userId?:number) {
  if(!canOperatePage()) return null
  const label = scope==='batch'?'撤回':'单条删除'
  const action = scope==='batch'?'撤回':'删除'
  return <ActionDialog trigger={<Button variant="ghost" size="sm" class="text-destructive">{label}</Button>}
    title={label} destructive confirmLabel={action}
    description={scope==='batch'?'本次发送的所有收件人都将看不到该消息。': '仅删除用户 '+userId+' 收到的这条消息。'}
    onConfirm={async (reason:string)=>{
      await apiData('messages/'+id+'/archive','POST',{scope,userId,reason})
      if(await refreshWrittenResources('已'+action+'，列表刷新失败','messages')) ElMessage.success('已'+action)
    }}/>
}
const BroadcastRemoval=defineComponent({
  props:{messageId:{type:String,required:true}},
  setup(props){
    const user=ref('')
    return ()=><div class="flex items-center gap-2">
      <input class="rounded border p-2" placeholder="输入要移除的用户 ID" inputmode="numeric" value={user.value}
        onInput={(event:Event)=>{user.value=(event.target as HTMLInputElement).value.trim()}}/>
      {/^[1-9]\d*$/.test(user.value)&&Number.isSafeInteger(Number(user.value))&&removeMessage(props.messageId,'single',Number(user.value))}
    </div>
  }
})
function renderMessageDetails(row: MR) {
  const content = recordData('messages', row.id)?.data.content
  const fields = [
    ['消息编号', row.id], ['消息标题', row.type], ['消息类型', row.category], ['发送对象', row.audience],
    ['发送渠道', row.channel], ['发送时间', row.sentAt], ['发送状态', row.status],
    ['失败原因', row.reason], ['收件范围', row.recipients.length === 1 ? '指定用户（1 人）' : row.userId],
  ]
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="link" size="sm" class="h-auto p-0" aria-label={`查看消息 ${row.id} 的详情`} />}>详情</DialogTrigger>
      <DialogContent class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>消息详情</DialogTitle>
          <DialogDescription>{row.type || '—'}</DialogDescription>
        </DialogHeader>
        <dl class="grid gap-3 text-sm sm:grid-cols-2">
          {fields.map(([label, value]) => <div key={label} class="min-w-0">
            <dt class="text-muted-foreground">{label}</dt>
            <dd class="break-words">{value || '—'}</dd>
          </div>)}
        </dl>
        <section class="border-t pt-3">
          <h3 class="mb-2 text-sm font-medium">正文</h3>
          <p class="whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-sm">{typeof content === 'string' && content.trim() ? content : '—'}</p>
        </section>
        {row.userId==='全部用户' && canOperatePage() && <BroadcastRemoval messageId={row.id}/>}
        {row.recipients.length > 0 && <section class="border-t pt-3">
          <h3 class="text-sm font-medium">收件名单</h3>
          <ul class="divide-y">
            {row.recipients.map(recipient => <li key={recipient.id} class="flex flex-wrap justify-between gap-x-3 py-2 text-sm">
              <span>用户 {recipient.id}</span><span>{recipient.phone}</span>{removeMessage(recipient.messageId,'single',Number(recipient.id))}
            </li>)}
          </ul>
        </section>}
      </DialogContent>
    </Dialog>
  )
}

const recordCols: Column<MR>[] = [
  { key: 'id', header: '消息编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'userPhone', header: '手机号', render: (r) => r.recipients.length > 1 || r.userId === '全部用户' ? r.userId : r.userPhone },
  { key: 'type', header: '消息标题' },
  { key: 'category', header: '消息类型' },
  { key: 'audience', header: '发送对象' },
  { key: 'channel', header: '发送渠道' },
  { key: 'sentAt', header: '发送时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.sentAt}</span> },
  { key: 'status', header: '发送状态', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'reason', header: '失败原因', render: (r) => <span class="text-muted-foreground">{r.reason}</span> },
  { key: 'actions', header: '操作', render: row => <div class="flex items-center">{renderMessageDetails(row)}{removeMessage(row.id,'batch')}</div> },
]
const recordExportCols: Column<MR>[] = [
  ...recordCols,
  { key: 'recipientCount', header: '收件人数' },
  { key: 'recipientIds', header: '收件用户 ID' },
]
const recipientUserIds = (row: MR) => row.recipients.map(recipient => recipient.id)

const Composer = defineComponent({
  name: "Composer",
  inheritAttrs: false,
  setup() {
    const form=reactive({category:'1',scope:'all',title:'',content:''})
    const selected=ref<number[]>([])
    const options=shallowRef<MessageRecipient[]>([])
    const searching=ref(false), searchError=ref(''), searched=ref(false)
    let searchVersion=0

    function clearRecipients() {
      searchVersion++
      selected.value=[]
      options.value=[]
      searching.value=false
      searchError.value=''
      searched.value=false
    }
    onBeforeUnmount(()=>{searchVersion++})

    async function searchRecipients(value:string) {
      const version=++searchVersion
      const query=value.trim()
      searchError.value=''
      searched.value=!!query
      options.value=options.value.filter(option=>selected.value.includes(option.id))
      searching.value=!!query
      if(!query)return
      try {
        const {items}=await apiData<{items:MessageRecipient[]}>('messages/recipients?q='+encodeURIComponent(query))
        if(version!==searchVersion)return
        const combined=new Map(options.value.map(option=>[option.id,option]))
        for(const item of items)combined.set(item.id,item)
        options.value=[...combined.values()]
      } catch(error) {
        if(version===searchVersion)searchError.value=error instanceof Error?error.message:'搜索用户失败'
      } finally {
        if(version===searchVersion)searching.value=false
      }
    }

    async function send(reason:string){
      if(!messageTypes.value.some(type=>String(type.id)===form.category))throw new Error('请选择有效的消息类型')
      if(!form.title.trim()||!form.content.trim())throw new Error('请填写消息标题和正文')
      const targeted=form.scope==='selected'
      if(targeted && (!selected.value.length || selected.value.length>maxRecipients)){
        throw new Error(`请选择 1–${maxRecipients} 位接收用户`)
      }
      await apiData('messages','POST',{
        title:form.title.trim(),content:form.content.trim(),typeId:Number(form.category),audience:targeted?'personal':'system',reason,
        ...(targeted ? {userIds:selected.value} : {}),
      })
      Object.assign(form,{title:'',content:''})
      clearRecipients()
      if(await refreshWrittenResources('站内信已发送，列表刷新失败','messages')) ElMessage.success('站内信已发送')
    }

    return () => {
      const targeted=form.scope==='selected'
      return (
        <Card class="max-w-2xl">
          <CardHeader>
            <CardTitle class="text-sm">手动发送站内信</CardTitle>
            <CardDescription class="text-xs">系统消息可发给全员或指定用户，贷／还款消息仅发给指定用户。</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="flex flex-col gap-1.5">
              <Label for="msg-category">消息类型</Label>
              <select id="msg-category" class="h-9 rounded-md border bg-background px-3 text-sm" value={form.category}
                onChange={(event:Event)=>{
                  form.category=(event.target as HTMLSelectElement).value
                }}>
                {messageTypes.value.map(type=><option key={type.id} value={String(type.id)}>{type.zh}</option>)}
              </select>
            </div>
            <div class="flex flex-col gap-1.5">
              <Label for="msg-target">发送对象</Label>
              <select id="msg-target" class="h-9 rounded-md border bg-background px-3 text-sm" value={form.scope}
                onChange={(event:Event)=>{form.scope=(event.target as HTMLSelectElement).value;clearRecipients()}}>
                <option value="all">全部用户</option>
                <option value="selected">指定用户</option>
              </select>
              {targeted && <>
                <ElSelect id="msg-recipients" aria-label="搜索并选择收件人" modelValue={selected.value} multiple filterable remote clearable
                  multipleLimit={maxRecipients} remoteMethod={searchRecipients} loading={searching.value}
                  placeholder="搜索手机号或用户编号"
                  noDataText={searched.value?'未找到匹配用户':'输入手机号或用户编号搜索'}
                  {...{'onUpdate:modelValue':(ids:number[])=>{selected.value=[...new Set(ids)]}}}>
                  {options.value.map(option=><ElOption key={option.id} value={option.id}
                    label={option.phone?`${option.phone}（用户 ${option.id}）`:`用户 ${option.id}`} />)}
                </ElSelect>
                {searchError.value && <p role="alert" class="text-xs text-destructive">{searchError.value}</p>}
              </>}
            </div>
            <div class="flex flex-col gap-1.5">
              <Label for="msg-title">消息标题</Label>
              <Input id="msg-title" maxlength={160} value={form.title} onValueChange={(v:string)=>{form.title=v}} placeholder="例如：还款提醒" />
            </div>
            <div class="flex flex-col gap-1.5">
              <Label for="msg-body">消息内容</Label>
              <Textarea id="msg-body" maxlength={2000} value={form.content} onValueChange={(v:string)=>{form.content=v}} rows={4} />
            </div>
            <div>
              <ActionDialog
                trigger={
                  <Button disabled={!messageTypes.value.length || (targeted && selected.value.length===0)}>
                    <Send data-icon="inline-start" /> 发送
                  </Button>
                }
                title="确认发送站内信"  onConfirm={send}
                description={targeted?`这条消息仅发送给已选的 ${selected.value.length} 位用户。`:'这条消息将发送给全部用户。'}
              />
            </div>
          </CardContent>
        </Card>
      )
    }
  },
})

export const MessagesModule = defineComponent({
  name: "MessagesModule",
  inheritAttrs: false,
  setup() {
    void apiData<{id:number;zh:string}[]>('messages/types').then(types=>{messageTypes.value=types}).catch(()=>ElMessage.error('消息类型获取失败，请刷新页面'))
    const templatesState = shallowRef(messageTemplates)

    return () => {
      const templates = templatesState.value
      const tplCols: Column<MT>[] = [
        { key: 'id', header: '模板编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'name', header: '模板名称', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'trigger', header: '业务事件' },
        { key: 'channel', header: '发送渠道' },
        { key: 'updatedAt', header: '更新时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.updatedAt}</span> },
        {
          key: 'status',
          header: '启用',
          render: (r) => {
            const enabled = r.status === '已启用'
            const action = enabled ? '停用' : '启用'
            if (!canOperatePage()) return <Switch checked={enabled} disabled aria-label={`模板状态 ${r.name}`} />
            return <ActionDialog
              trigger={<button type="button" role="switch" aria-checked={enabled} aria-label={`${action}模板 ${r.name}`}
                class={`size-4 rounded border text-xs leading-none focus-visible:ring-2 ${enabled ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}>
                {enabled ? '✓' : ''}
              </button>}
              title={`确认${action}模板`}
              onConfirm={async (reason:string) => {
                await apiData(`message-templates/${r.id}/status`, 'POST', { reason, status: enabled ? 'disabled' : 'active' })
                const index = messageTemplates.findIndex(template => template.id === r.id)
                if (index >= 0) messageTemplates.splice(index, 1, { ...r, status: enabled ? '已停用' : '已启用' })
                void refreshAfterWrite('message-templates')
              }}
            />
          },
        },
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) => canOperatePage() && <div class="flex justify-end gap-1">
            <MessageTemplateEditor template={r} />
            <ActionDialog
              trigger={<Button variant="ghost" size="sm" class="text-destructive">删除</Button>}
              title="删除消息模板" description={`确认删除「${r.name}」？历史发送记录仍可查看。`}
              destructive  confirmLabel="删除"
              onConfirm={async (reason:string) => {
                await apiData(`message-templates/${r.id}/archive`, 'POST', { reason })
                const index = messageTemplates.findIndex(template => template.id === r.id)
                if (index >= 0) messageTemplates.splice(index, 1)
                void refreshAfterWrite('message-templates')
              }}
            />
          </div>,
        },
      ]
      return (
        <Tabs defaultValue="templates">
          <TabsList>
            <TabsTrigger value="templates">消息模板</TabsTrigger>
            <TabsTrigger value="send">消息发送</TabsTrigger>
            <TabsTrigger value="records">发送记录</TabsTrigger>
          </TabsList>
          <TabsContent value="templates">
            <DataTable columns={tplCols} data={templates} rowKey="id" numericSearchKey="id" searchKeys={['name']} toolbar={canOperatePage() ? <MessageTemplateEditor /> : undefined} />
          </TabsContent>
          <TabsContent value="send">
            {canOperatePage() ? <Composer /> : <p class="text-sm text-muted-foreground">当前账号没有站内信发送权限。</p>}
          </TabsContent>
          <TabsContent value="records">
            <DataTable
              columns={recordCols}
              data={messageRecords}
              rowKey="id"
              exportName="发送记录" userSearchResource="messages"
              exportColumns={recordExportCols} rowUserIds={recipientUserIds}
              numericSearchKey="id"
              searchKeys={['id', 'userId']}
              filters={[
                { key: 'category', label: '消息类型', options: messageTypes.value.map(type=>type.zh) },
                { key: 'channel', label: '渠道', options: ['站内信', '短信', '推送', '邮件'] },
                { key: 'status', label: '状态', options: ['发送成功', '发送中', '发送失败'] },
              ]}
            />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
