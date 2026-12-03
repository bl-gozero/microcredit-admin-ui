import { defineComponent, reactive, shallowRef } from 'vue'
import { Send } from 'lucide-vue-next'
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
import { confirmChange, messageRecords, messageTemplates, refreshAfterWrite, saveRecordData } from '@/lib/page-data'

import { apiData, canOperatePage } from '@/lib/admin-auth'
import { TemplateBodyEditor } from './record-dialogs'

type MT = (typeof messageTemplates)[number]
type MR = (typeof messageRecords)[number]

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
          render: (r) => (
            <Switch
              checked={r.status === '已启用'}
              disabled={!canOperatePage()}
              aria-label={`启用模板 ${r.name}`}
              onCheckedChange={(v: boolean) => confirmChange(reason=>saveRecordData('message-templates',r.id,{},reason,undefined,v?'active':'disabled'))}
            />
          ),
        },
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) => <TemplateBodyEditor resource="message-templates" code={r.id} title="编辑消息模板" />,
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
            <DataTable columns={tplCols} data={templates} rowKey="id" numericSearchKey="id" searchKeys={['name']} />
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
