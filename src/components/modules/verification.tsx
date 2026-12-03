import { defineComponent } from 'vue'
import { IdCard, ScanFace } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { DataTable, type Column } from '@/components/admin/data-table'
import { ActionDialog } from '@/components/admin/action-dialog'
import { InfoGrid, Notice, StatusBadge } from '@/components/admin/shared'
import { mutateRow, refreshAfterWrite, verifications } from '@/lib/page-data'

type V = (typeof verifications)[number]

const canReview = (row: V) => ['pending','reviewing'].includes(row.state)
const isAbnormal = (row: V) => row.state==='reviewing' || row.matchResult==='不一致' || row.faceScore!==null && row.faceScore<75

const ReviewSheet = defineComponent({
  name: "ReviewSheet",
  inheritAttrs: false,
  setup(_, { attrs }) {
    function render({ row, onChange }: { row: V; onChange: (status: string, reason:string) => Promise<void> }) {
      return (
        <Sheet>
          <SheetTrigger render={<Button variant="link" size="sm" class="h-auto p-0" />}>{canReview(row)?'审核':'查看'}</SheetTrigger>
          <SheetContent class="w-full overflow-y-auto sm:max-w-lg">
            <SheetHeader>
              <SheetTitle>认证审核 · {row.userName}</SheetTitle>
              <SheetDescription>
                认证编号 {row.id} · 待审核可直接处理或转人工复核，退回或拒绝后用户可重新提交。
              </SheetDescription>
            </SheetHeader>
            <div class="flex flex-col gap-4 px-4">
              <div class="grid grid-cols-2 gap-3">
                {['证件正面', '证件反面', '手持证件', '人脸活体'].map((label, i) => (
                  <figure key={label} class="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-md border border-dashed bg-muted/50 text-muted-foreground">
                    {i < 3 ? <IdCard class="size-6" aria-hidden="true" /> : <ScanFace class="size-6" aria-hidden="true" />}
                    <figcaption class="text-xs">{label}（演练未采集）</figcaption>
                  </figure>
                ))}
              </div>
              <InfoGrid
                items={[
                  { label: '证件类型', value: row.docType },
                  { label: '证件有效期至', value: row.docExpiry },
                  { label: '人脸比对分', value: row.faceScore===null?'未检测':`${row.faceScore} 分` },
                  { label: '信息比对结果', value: <StatusBadge status={row.matchResult} /> },
                  { label: '当前状态', value: <StatusBadge status={row.status} /> },
                  { label: '提交时间', value: row.submittedAt },
                  { label: '审核人', value: row.reviewer },
                  { label: '审核时间', value: row.reviewedAt },
                  { label: '审核原因', value: row.reason },
                ]}
              />
              <Notice>演练仅用于验证审核流转。</Notice>
            </div>
            {canReview(row) && <SheetFooter class="flex-row flex-wrap justify-end">
              {row.state==='pending' && <ActionDialog trigger={<Button variant="outline">转人工复核</Button>} title="转人工复核" requireReason onConfirm={(reason:string) => onChange('review',reason)} />}
              <ActionDialog trigger={<Button variant="outline">要求重新提交</Button>} title="要求用户重新提交" requireReason reasonLabel="重新提交原因" onConfirm={(reason:string) => onChange('resubmit',reason)} />
              <ActionDialog trigger={<Button variant="destructive">拒绝</Button>} title="拒绝认证" requireReason reasonLabel="拒绝原因" destructive confirmLabel="确认拒绝" onConfirm={(reason:string) => onChange('reject',reason)} />
              <ActionDialog trigger={<Button>审核通过</Button>} title="确认审核通过" description="正常账号审核通过后可发起贷款申请。" requireReason onConfirm={(reason:string) => onChange('approve',reason)} />
            </SheetFooter>}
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
      const update = async (row:V,action:string,reason:string) => {
        await mutateRow('verification',row.id,'POST','/actions',{action,reason:reason.trim(),expectedStatus:row.state})
        await refreshAfterWrite('verification')
      }

      const columns: Column<V>[] = [
        { key: 'id', header: '认证编号', render: (r) => <span class="font-mono text-xs">{r.id}</span> },
        { key: 'userId', header: '用户编号', render: (r) => <span class="font-mono text-xs">{r.userId}</span> },
        { key: 'userPhone', header: '手机号' },
        { key: 'userName', header: '证件姓名' },
        { key: 'docType', header: '证件类型' },
        { key: 'submittedAt', header: '提交时间', render: (r) => <span class="tabular-nums text-muted-foreground">{r.submittedAt}</span> },
        { key: 'faceScore', header: '人脸比对', render: (r) => <span class={r.faceScore !== null && r.faceScore < 75 ? 'text-destructive tabular-nums' : 'tabular-nums'}>{r.faceScore ?? '未检测'}</span> },
        { key: 'status', header: '审核状态', render: (r) => <StatusBadge status={r.status} /> },
        { key: 'reviewer', header: '审核人员' },
        { key: 'actions', header: '操作', className: 'text-right', render: (r) => <ReviewSheet row={r} onChange={(action:string,reason:string) => update(r,action,reason)} /> },
      ]

      const pending = rows.filter(canReview)
      const abnormal = rows.filter(isAbnormal)

      return (
        <Tabs defaultValue="review">
          <TabsList>
            <TabsTrigger value="review">认证审核（{pending.length}）</TabsTrigger>
            <TabsTrigger value="records">认证记录</TabsTrigger>
            <TabsTrigger value="abnormal">异常处理（{abnormal.length}）</TabsTrigger>
          </TabsList>
          <TabsContent value="review">
            <DataTable userSearchResource="verification" columns={columns} data={pending} rowKey="id" exportName="待审核认证" searchKeys={['id', 'userId', 'userName']} searchPlaceholder="认证编号 / 用户编号 / 姓名" />
          </TabsContent>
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
            <Notice tone="danger">此处显示已转人工复核、比对不一致或人脸比对分低于 75 分的记录。</Notice>
            <DataTable userSearchResource="verification"
              columns={[
                ...columns.slice(0, 3),
                { key: 'matchResult', header: '异常原因', render: (r: V) => <StatusBadge status={r.matchResult==='不一致'?'信息比对不一致':r.faceScore!==null&&r.faceScore<75?'人脸比对分过低':'人工复核'} /> },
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
