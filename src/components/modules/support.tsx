import { defineComponent, shallowRef } from 'vue'
import { RouterLink } from 'vue-router'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { recordData, runRecordAction, TICKET_CATEGORIES, tickets } from '@/lib/page-data'
import { SupportChat } from './support-chat'
import { canViewPage } from '@/lib/admin-auth'

type TK = (typeof tickets)[number]

export const SupportModule = defineComponent({
  name: "SupportModule",
  inheritAttrs: false,
  setup() {
    const rowsState = shallowRef(tickets)

    return () => {
      const rows = rowsState.value

      const columns: Column<TK>[] = [
        { key: 'id', header: '工单编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
        { key: 'userPhone', header: '手机号' },
        { key: 'category', header: '分类' },
        { key: 'title', header: '问题描述', render: (r) => <span class="font-medium">{r.title}</span> },
        { key: 'priority', header: '优先级', render: (r) => <StatusBadge status={`${r.priority}优先级`} /> },
        { key: 'assignee', header: '处理人' },
        { key: 'createdAt', header: '创建时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.createdAt}</span> },
        { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'actions',
          header: '操作',
          className: 'text-right',
          render: (r) => {
            const ticket=recordData('support',r.id)?.data
            const applicationCode=typeof ticket?.applicationCode==='string'?ticket.applicationCode:''
            return ['待处理', '处理中'].includes(r.status) ? (
              <ActionDialog
                trigger={
                  <Button variant="link" size="sm" class="h-auto p-0">
                    回复并解决
                  </Button>
                }
                title={`处理工单 ${r.id}`}
                description={r.title}
                requireReason
                reasonLabel="回复内容"
                confirmLabel="标记为已解决"
                onConfirm={(reason:string) => runRecordAction('support',r.id,'resolve',reason)}>
                {applicationCode&&canViewPage('/applications')&&<RouterLink class="text-sm text-primary underline"
                  to={{path:'/applications',query:{search:applicationCode}}}>订单 {applicationCode}</RouterLink>}
                <p class="whitespace-pre-wrap text-sm">{String(ticket?.content ?? ticket?.description ?? '')}</p>
              </ActionDialog>
            ) : (
              <span class="text-xs text-muted-foreground">—</span>
            )
          },
        },
      ]

      const counts = TICKET_CATEGORIES.map((c) => ({ c, n: rows.filter((r) => r.category === c).length, open: rows.filter((r) => r.category === c && ['待处理', '处理中'].includes(r.status)).length }))

      return (
        <Tabs defaultValue="list">
          <TabsList>
            <TabsTrigger value="chat">在线会话</TabsTrigger>
            <TabsTrigger value="list">工单列表</TabsTrigger>
            <TabsTrigger value="categories">工单分类</TabsTrigger>
          </TabsList>
          <TabsContent value="chat"><SupportChat /></TabsContent>
          <TabsContent value="list">
            <DataTable userSearchResource="support"
              columns={columns}
              data={rows}
              rowKey="id"
              exportName="工单列表"
              numericSearchKey="id" searchKeys={['id', 'userId', 'title']}
              filters={[
                { key: 'category', label: '分类', options: TICKET_CATEGORIES },
                { key: 'status', label: '状态', options: ['待处理', '处理中', '已解决', '已关闭'] },
                { key: 'priority', label: '优先级', options: ['高', '中', '低'] },
              ]}
            />
          </TabsContent>
          <TabsContent value="categories" class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {counts.map(({ c, n, open }) => (
              <Card key={c} class="py-4">
                <CardContent class="flex items-center justify-between px-4">
                  <div>
                    <p class="text-sm font-medium">{c}</p>
                    <p class="text-xs text-muted-foreground">待处理 {open} 单</p>
                  </div>
                  <span class="text-2xl font-semibold tabular-nums">{n}</span>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      )
    }
  },
})
