import { defineComponent, reactive, shallowRef } from 'vue'
import { Plus, Send } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { messageRecords, messageTemplates, recordData, refreshAfterWrite } from '@/lib/page-data'

import { apiData, canOperatePage } from '@/lib/admin-auth'

type MT = (typeof messageTemplates)[number]
type MR = (typeof messageRecords)[number]

const MessageTemplateEditor = defineComponent({
  props: { template: Object as () => MT },
  setup(props) {
    const form = reactive({ name: '', trigger: '', channel: '', content: '' })
    function reset() {
      const row = props.template && recordData('message-templates', props.template.id)
      Object.assign(form, {
        name: row?.title ?? '',
        trigger: String(row?.data.trigger ?? ''),
        channel: String(row?.data.channel ?? ''),
        content: String(row?.data.content ?? ''),
      })
    }
    async function save(reason: string) {
      const { name, trigger, channel, content } = form
      if (![name, trigger, channel, content].every(value => value.trim())) {
        throw new Error('请填写模板名称、触发方式、发送渠道和正文')
      }
      const path = props.template ? 'message-templates/' + props.template.id : 'message-templates'
      await apiData(path, props.template ? 'PATCH' : 'POST', {
        title: name, data: { trigger, channel, content }, reason,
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
        requireReason confirmLabel="保存" onConfirm={save}
      >
        <div class="grid gap-3">
          <Label class="grid gap-1.5">模板名称<Input maxlength={160} value={form.name} onValueChange={(v:string) => { form.name = v }} /></Label>
          <Label class="grid gap-1.5">触发方式<Input maxlength={80} value={form.trigger} onValueChange={(v:string) => { form.trigger = v }} placeholder="例如：系统自动" /></Label>
          <Label class="grid gap-1.5">发送渠道<Input maxlength={80} value={form.channel} onValueChange={(v:string) => { form.channel = v }} placeholder="例如：短信 / 推送" /></Label>
          <Label class="grid gap-1.5">正文<Textarea rows={4} maxlength={2000} value={form.content} onValueChange={(v:string) => { form.content = v }} /></Label>
        </div>
      </ActionDialog>
    )
  },
})

const recordCols: Column<MR>[] = [
  { key: 'id', header: '消息编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
  { key: 'userPhone', header: '手机号' },
  { key: 'type', header: '消息类型' },
  { key: 'channel', header: '发送渠道' },
  { key: 'sentAt', header: '发送时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.sentAt}</span> },
  { key: 'status', header: '发送状态', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'reason', header: '失败原因', render: (r) => <span class="text-muted-foreground">{r.reason}</span> },
]

const Composer = defineComponent({
  name: "Composer",
  inheritAttrs: false,
  setup() {
    const form=reactive({targets:'',title:'',content:''})
    async function send(reason:string){
      if(!form.title.trim()||!form.content.trim()||!channelsState.value.length)throw new Error('请填写标题、正文并选择渠道')
      await apiData('messages','POST',{title:form.title.trim(),status:'succeeded',reason,data:{
        targets:form.targets.trim(),content:form.content.trim(),channels:channelsState.value,
      }})
      Object.assign(form,{targets:'',title:'',content:''})
      await refreshAfterWrite('messages')
    }
    const channelsState = shallowRef<string[]>(['推送'])
    const setChannels = (next: typeof channelsState.value | ((previous: typeof channelsState.value) => typeof channelsState.value)) => {
      channelsState.value = typeof next === "function" ? next(channelsState.value) : next
    }

    return () => {
      const channels = channelsState.value
      const toggle = (c: string, v: boolean) => setChannels((p) => (v ? [...p, c] : p.filter((x) => x !== c)))
      return (
        <Card class="max-w-2xl">
          <CardHeader>
            <CardTitle class="text-sm">手动发送消息</CardTitle>
            <CardDescription class="text-xs">向指定用户或用户分组发送运营 / 服务通知。</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div class="flex flex-col gap-1.5">
              <Label for="msg-target">接收对象</Label>
              <Input id="msg-target" value={form.targets} onValueChange={(v:string)=>{form.targets=v}} placeholder="输入用户编号，多个用逗号分隔；留空发送给全部用户" />
            </div>
            <fieldset class="flex flex-col gap-2">
              <legend class="mb-1.5 text-sm font-medium">发送渠道</legend>
              <div class="flex gap-4">
                {['短信', '推送', '邮件'].map((c) => (
                  <Label key={c} class="font-normal">
                    <Checkbox checked={channels.includes(c)} onCheckedChange={(v: boolean) => toggle(c, v === true)} />
                    {c}
                  </Label>
                ))}
              </div>
            </fieldset>
            <div class="flex flex-col gap-1.5">
              <Label for="msg-title">消息标题</Label>
              <Input id="msg-title" value={form.title} onValueChange={(v:string)=>{form.title=v}} placeholder="例如：还款提醒" />
            </div>
            <div class="flex flex-col gap-1.5">
              <Label for="msg-body">消息内容</Label>
              <Textarea id="msg-body" value={form.content} onValueChange={(v:string)=>{form.content=v}} rows={4} placeholder="支持变量：{userName} {amount} {dueDate}" />
            </div>
            <div>
              <ActionDialog
                trigger={
                  <Button>
                    <Send data-icon="inline-start" /> 发送
                  </Button>
                }
                title="确认模拟发送消息" requireReason onConfirm={send}
                description={`将通过 ${channels.join(' / ') || '—'} 生成模拟发送记录。`}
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
    const templatesState = shallowRef(messageTemplates)

    return () => {
      const templates = templatesState.value
      const tplCols: Column<MT>[] = [
        { key: 'id', header: '模板编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'name', header: '模板名称', render: (r) => <span class="font-medium">{r.name}</span> },
        { key: 'trigger', header: '触发方式' },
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
              title={`确认${action}模板`} requireReason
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
              destructive requireReason confirmLabel="删除"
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
            <Composer />
          </TabsContent>
          <TabsContent value="records">
            <DataTable
              columns={recordCols}
              data={messageRecords}
              rowKey="id"
              exportName="发送记录" userSearchResource="messages"
              numericSearchKey="id"
              searchKeys={['id', 'userId']}
              filters={[
                { key: 'channel', label: '渠道', options: ['短信', '推送', '邮件'] },
                { key: 'status', label: '状态', options: ['发送成功', '发送中', '发送失败'] },
              ]}
            />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
