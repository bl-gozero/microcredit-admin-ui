import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { InfoGrid, PageHeader, StatusBadge } from '@/components/admin/shared'
import { UserAccountActions } from '@/components/modules/user-account-actions'
import { applications, operationLogs, users, verifications } from '@/lib/mock-data'
import { money } from '@/lib/format'

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = users.find((u) => u.id === id)
  if (!user) notFound()

  const userApps = applications.filter((a) => a.userId === user.id)
  const verification = verifications.find((v) => v.userId === user.id)
  const logs = operationLogs.slice(0, 5)

  return (
    <>
      <div>
        <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/users" />}>
          <ArrowLeft data-icon="inline-start" /> 返回用户列表
        </Button>
      </div>
      <PageHeader title={`${user.name}`} description={`用户编号 ${user.id} · 注册于 ${user.registeredAt}`} actions={<UserAccountActions initialStatus={user.accountStatus} />} />

      <Tabs defaultValue="basic">
        <TabsList>
          <TabsTrigger value="basic">基本资料</TabsTrigger>
          <TabsTrigger value="cert">身份认证</TabsTrigger>
          <TabsTrigger value="loan">贷款信息</TabsTrigger>
          <TabsTrigger value="security">账户安全</TabsTrigger>
          <TabsTrigger value="logs">操作记录</TabsTrigger>
        </TabsList>

        <TabsContent value="basic">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">基本资料</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoGrid
                cols={3}
                items={[
                  { label: '用户名称', value: user.name },
                  { label: '手机号码', value: user.phone },
                  { label: '邮箱地址', value: user.email },
                  { label: '所在国家', value: user.country },
                  { label: '注册渠道', value: user.channel },
                  { label: '注册时间', value: user.registeredAt },
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cert">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">身份认证信息</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoGrid
                cols={3}
                items={[
                  { label: '认证状态', value: <StatusBadge status={user.certStatus} /> },
                  { label: '证件类型', value: verification?.docType ?? '—' },
                  { label: '提交时间', value: verification?.submittedAt ?? '—' },
                  { label: '人脸比对分', value: verification ? `${verification.faceScore} 分` : '—' },
                  { label: '证件有效期至', value: verification?.docExpiry ?? '—' },
                  { label: '审核人员', value: verification?.reviewer ?? '—' },
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="loan">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">贷款信息</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <InfoGrid
                cols={3}
                items={[
                  { label: '当前贷款状态', value: <StatusBadge status={user.loanStatus} /> },
                  { label: '历史申请次数', value: userApps.length },
                  { label: '绑定设备', value: user.device },
                ]}
              />
              <ul className="divide-y rounded-md border text-sm">
                {userApps.length === 0 ? (
                  <li className="p-3 text-muted-foreground">暂无贷款申请记录</li>
                ) : (
                  userApps.map((a) => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                      <span className="font-mono text-xs">{a.id}</span>
                      <span>{a.product}</span>
                      <span className="tabular-nums">{money(a.amount)}</span>
                      <span className="text-muted-foreground tabular-nums">{a.appliedAt}</span>
                      <StatusBadge status={a.status} />
                    </li>
                  ))
                )}
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">账户安全</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoGrid
                cols={3}
                items={[
                  { label: '最近登录时间', value: user.lastLoginAt },
                  { label: '最近登录 IP', value: <span className="font-mono">{user.ip}</span> },
                  { label: '登录设备', value: user.device },
                  { label: '谷歌账户授权', value: <StatusBadge status={user.loanStatus === '无贷款' ? '—' : '已启用'} /> },
                  { label: '支付密码', value: '已设置' },
                  { label: '异常登录（30天）', value: '0 次' },
                ]}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">后台操作记录</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="flex flex-col gap-3 border-l pl-4">
                {logs.map((l) => (
                  <li key={l.id} className="relative text-sm">
                    <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-primary" aria-hidden="true" />
                    <p className="font-medium">
                      {l.operator} · {l.content}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {l.time} · {l.before} → {l.after}
                    </p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  )
}
