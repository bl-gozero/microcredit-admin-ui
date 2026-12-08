import { defineComponent, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendChart, type ChartConfig } from '@/components/ui/chart'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { AnnouncementCreate, announcementTypes } from '@/components/modules/announcement-create'
import { announcementBody, announcements, channelStats, publishAnnouncement, reloadResource, showAnnouncements, withdrawAnnouncement } from '@/lib/page-data'
import { num } from '@/lib/format'
import { apiData } from '@/lib/admin-auth'

type N = (typeof announcements)[number]
type CS = (typeof channelStats)[number]

const announcementColumns = (publish:(code:string,reason:string)=>Promise<void>, refreshing:()=>boolean,
  canEdit:()=>boolean, edited:()=>void): Column<N>[] => [
  { key: 'id', header: '编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
  { key: 'title', header: '公告标题', render: (r) => <span class="font-medium">{r.title}</span> },
  { key: 'type', header: '类型' },
  { key: 'author', header: '发布人' },
  { key: 'publishedAt', header: '发布时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.publishedAt}</span> },
  { key: 'status', header: '状态', render: (r) => <StatusBadge status={r.status} /> },
  {
    key: 'actions',
    header: '操作',
    className: 'text-right',
    render: (r) => (
      <div class="flex justify-end gap-3">
        {canEdit() && ['草稿','待发布'].includes(r.status) &&
          <AnnouncementCreate notice={r} disabled={refreshing()} onSaved={edited} />}
        {r.status === '已发布' ? (
          canEdit() && <ActionDialog trigger={<Button variant="link" size="sm" class="h-auto p-0 text-destructive">撤回</Button>}
            title={`撤回公告「${r.title}」`}  destructive
            onConfirm={(reason:string)=>withdrawAnnouncement(r.id,reason)} />
        ) : ['草稿','待发布'].includes(r.status) ? (
          <ActionDialog trigger={<Button variant="link" size="sm" class="h-auto p-0" disabled={refreshing()}>发布</Button>}
            title={`发布公告「${r.title}」`}  reasonLabel="发布原因" confirmLabel="确认发布"
            onConfirm={(reason:string)=>publish(r.id,reason)}>
            <p class="max-h-44 overflow-auto whitespace-pre-wrap break-words text-sm">{announcementBody(r.id)}</p>
          </ActionDialog>
        ) : null}
      </div>
    ),
  },
]

const statCols: Column<CS>[] = [
  { key: 'name', header: '推广渠道', render: (r) => <span class="font-medium">{r.name}</span> },
  { key: 'registered', header: '注册用户', className: 'text-right', render: (r) => <span class="tabular-nums">{num(r.registered)}</span> },
  { key: 'verified', header: '完成认证', className: 'text-right', render: (r) => <span class="tabular-nums">{num(r.verified)}</span> },
  { key: 'applied', header: '提交申请', className: 'text-right', render: (r) => <span class="tabular-nums">{num(r.applied)}</span> },
  { key: 'disbursed', header: '成功放款', className: 'text-right', render: (r) => <span class="tabular-nums">{num(r.disbursed)}</span> },
  { key: 'conversion', header: '注册→放款转化', className: 'text-right', render: (r) => <span class="font-medium tabular-nums">{r.conversion}%</span> },
]

const chartConfig = {
  registered: { label: '注册', color: 'var(--chart-1)' },
  applied: { label: '申请', color: 'var(--chart-2)' },
  disbursed: { label: '放款', color: 'var(--chart-3)' },
} satisfies ChartConfig

const PromotionStatistics = () => (
  <div class="flex flex-col gap-4">
    <Card>
      <CardHeader>
        <CardTitle class="text-sm">渠道转化漏斗</CardTitle>
      </CardHeader>
      <CardContent>
        <TrendChart data={channelStats} config={chartConfig} keys={["registered", "applied", "disbursed"]} category="name" mode="bar" />
      </CardContent>
    </Card>
    <DataTable columns={statCols} data={channelStats} rowKey="name" exportName="推广统计" />
  </div>
)

export const OperationsModule = defineComponent({
  name: "OperationsModule",
  inheritAttrs: false,
  setup() {
    if (!showAnnouncements) return () => <PromotionStatistics />

    const refreshing=ref(false)
    const refreshFailed=ref(false)
    const canEdit=ref(false)
    onMounted(async () => {
      try {
        canEdit.value=(await apiData<{canEdit:boolean}>('operations/capabilities')).canEdit
      } catch(error) {
        ElMessage.error(error instanceof Error ? error.message : '无法加载公告编辑权限')
      }
    })
    async function refresh() {
      if(refreshing.value)return
      refreshing.value=true
      try {
        await reloadResource('operations')
        refreshFailed.value=false
      } catch {
        refreshFailed.value=true
      } finally {
        refreshing.value=false
      }
    }
    const annCols=announcementColumns(async (code,reason)=>{
      await publishAnnouncement(code,reason)
      ElMessage.success('公告已发布')
      void refresh()
    },()=>refreshing.value,()=>canEdit.value,()=>{
      ElMessage.success('公告已保存')
      void refresh()
    })
    return () => {
      return (
        <Tabs defaultValue="announcements">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="announcements">公告管理</TabsTrigger>
              <TabsTrigger value="promotion">推广统计</TabsTrigger>
            </TabsList>
            {canEdit.value&&<AnnouncementCreate disabled={refreshing.value} onSaved={()=>{
              ElMessage.success('草稿已保存')
              void refresh()
            }} />}
          </div>
          {refreshFailed.value&&<div role="alert" class="flex items-center gap-2 text-sm">
            <span>公告操作已完成，列表刷新失败。</span>
            <Button variant="link" disabled={refreshing.value} onClick={refresh}>重试刷新</Button>
          </div>}
          <TabsContent value="announcements">
            <DataTable
              columns={annCols}
              data={announcements}
              rowKey="id"
              searchKeys={['title']}
              numericSearchKey="id"
              searchPlaceholder="公告编号 / 标题"
              filters={[
                { key: 'type', label: '类型', options: announcementTypes },
                { key: 'status', label: '状态', options: ['草稿', '待发布', '已发布'] },
              ]}
            />
          </TabsContent>
          <TabsContent value="promotion" class="flex flex-col gap-4">
            <PromotionStatistics />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
