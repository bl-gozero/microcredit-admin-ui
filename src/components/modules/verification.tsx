import { defineComponent } from 'vue'
import { VerificationPhotos } from './verification-photos'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DataTable, type Column } from '@/components/admin/data-table'
import { InfoGrid, Notice, StatusBadge } from '@/components/admin/shared'
import { verifications } from '@/lib/page-data'

type V = (typeof verifications)[number]

const isAbnormal = (row: V) => row.state==='reviewing' || row.matchResult==='不一致'

const ReviewSheet = defineComponent({
  name: "ReviewSheet",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({ row }: { row: V }) {
      return (
        <Sheet>
          <SheetTrigger render={<Button variant="link" size="sm" class="h-auto p-0" />}>查看</SheetTrigger>
          <SheetContent class="w-full overflow-y-auto sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>认证详情 · {row.userName}</SheetTitle>
              <SheetDescription>
                认证编号 {row.id}
              </SheetDescription>
            </SheetHeader>
            <div class="flex flex-col gap-4 px-4">
              <VerificationPhotos id={row.id} kinds={row.photoKinds} documentType={row.docType} />
              <InfoGrid
                items={[
                  { label: '证件类型', value: row.docType },
                  { label: '证件有效期至', value: row.docExpiry },
                  { label: '信息比对结果', value: <StatusBadge status={row.matchResult} /> },
                  { label: '当前状态', value: <StatusBadge status={row.status} /> },
                  { label: '提交时间', value: row.submittedAt },
                  { label: '审核人', value: row.reviewer },
                  { label: '审核时间', value: row.reviewedAt },
                  { label: '审核原因', value: row.reason },
                ]}
              />
            </div>
          </SheetContent>
        </Sheet>
      )
    }
    return () => render(attrs as never)
  },
})

export const VerificationModule = defineComponent({
  name: "VerificationModule",
  inheritAttrs: false,
  setup() {
    return () => {
      const rows = verifications

      const columns: Column<V>[] = [
        { key: 'id', header: '认证编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
        { key: 'userPhone', header: '手机号' },
        { key: 'userName', header: '证件姓名' },
        { key: 'docType', header: '证件类型' },
        { key: 'submittedAt', header: '提交时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.submittedAt}</span> },
        { key: 'status', header: '审核状态', render: (r) => <StatusBadge status={r.status} /> },
        { key: 'reviewer', header: '审核人员' },
        { key: 'actions', header: '操作', className: 'text-right', render: (r) => <ReviewSheet row={r} /> },
      ]

      const abnormal = rows.filter(isAbnormal)

      return (
        <Tabs defaultValue="records">
          <TabsList>
            <TabsTrigger value="records">认证记录</TabsTrigger>
            <TabsTrigger value="abnormal">异常记录（{abnormal.length}）</TabsTrigger>
          </TabsList>
          <TabsContent value="records">
            <DataTable userSearchResource="verification"
              columns={columns}
              data={rows}
              rowKey="id"
              exportName="认证记录"
              searchKeys={['id', 'userId', 'userName']}
              searchPlaceholder="认证编号 / 用户编号 / 姓名"
              filters={[
                { key: 'status', label: '状态', options: ['待审核', '人工复核', '待重新提交', '审核通过', '审核失败'] },
                { key: 'docType', label: '证件', options: ['身份证', '护照', '居留证'] },
              ]}
            />
          </TabsContent>
          <TabsContent value="abnormal" class="flex flex-col gap-3">
            <Notice tone="danger">此处显示已转人工复核或证件信息比对不一致的记录。</Notice>
            <DataTable userSearchResource="verification"
              columns={[
                ...columns.slice(0, 3),
                { key: 'matchResult', header: '异常原因', render: (r: V) => <StatusBadge status={r.matchResult==='不一致'?'信息比对不一致':'人工复核'} /> },
                ...columns.slice(5),
              ]}
              data={abnormal}
              rowKey="id"
              exportName="认证异常"
            />
          </TabsContent>
        </Tabs>
      )
    }
  },
})
