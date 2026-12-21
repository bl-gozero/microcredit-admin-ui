import { formatAdminTime } from '@/lib/admin-time'
import { useRoute } from 'vue-router'
import { defineComponent, ref, watch } from 'vue'
import Link from '@/lib/link'
import { ArrowLeft } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { InfoGrid, PageHeader, StatusBadge } from '@/components/admin/shared'
import { UserAccountActions } from '@/components/modules/user-account-actions'
import { UserActivity } from '@/components/modules/user-activity'
import { VerificationPhotos } from '@/components/modules/verification-photos'
import { applications, countryLabel, currencyDigits, loadPageData, users, verifications } from '@/lib/page-data'
import { apiData, canOperatePage, canViewPage } from '@/lib/admin-auth'
import { Textarea } from '@/components/ui/textarea'
import { money } from '@/lib/format'

type CreditIncrease = { applicationCode: string; beforeMinor: number; afterMinor: number; increaseMinor: number; createdAt: string }

type Fields = Record<string, string | number | boolean | undefined>
type ReceivingAccount = {institution:string;last4:string;default:boolean;revision:string;number?:string}
type VerificationProfile = { personal?: Fields; emergency?: Fields; wallets?: ReceivingAccount[]; bankCard?: ReceivingAccount }

const profileGroups = [
  ['个人基本信息', 'personal', { realName: '证件姓名', age: '年龄', gender: '性别', maritalStatus: '婚配状态', children: '子女个数', email: '邮箱' }],
] as const

const UserLedgerMode = defineComponent({
  props:{userId:{type:String,required:true}},
  setup(props) {
    const saved = ref<boolean>()
    const draft = ref(false), reason = ref(''), busy = ref(false)
    const error = ref('')
    async function load(save=false) {
      busy.value = true
      error.value = ''
      try {
        const path='users/'+encodeURIComponent(props.userId)+'/ledger-only'
        const result = save
          ? await apiData<{ledgerOnly:boolean}>(path,'PUT',{ledgerOnly:draft.value,reason:reason.value.trim()})
          : await apiData<{ledgerOnly:boolean}>(path)
        saved.value = draft.value = result.ledgerOnly
        reason.value = ''
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '用户模式请求失败'
      } finally { busy.value = false }
    }
    void load()
    return () => <Card>
      <CardHeader><CardTitle class="text-sm">用户端模式</CardTitle></CardHeader>
      <CardContent class="grid gap-3">
        <p class="text-sm">{saved.value===undefined?'—':saved.value?'仅记账':'跟随系统设置'}</p>
        {saved.value!==undefined&&canOperatePage('/users')&&<>
          <label class="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.value} disabled={busy.value} onChange={event=>{draft.value=(event.target as HTMLInputElement).checked}} />仅记账
          </label>
          {draft.value!==saved.value&&<div class="grid gap-2">
            <Textarea value={reason.value} maxlength={500} disabled={busy.value} placeholder="请输入操作原因" aria-label="操作原因" onValueChange={(value:string)=>{reason.value=value}} />
            <Button class="justify-self-start" disabled={busy.value||!reason.value.trim()} onClick={()=>void load(true)}>保存模式</Button>
          </div>}
        </>}
        {error.value&&<p role="alert" class="text-sm text-destructive">{error.value}</p>}
        {error.value&&saved.value===undefined&&<Button class="justify-self-start" variant="outline" onClick={()=>void load()}>重试</Button>}
      </CardContent>
    </Card>
  },
})

function profileValue(key: string, value: Fields[string], fields: Fields) {
  if (typeof value === 'boolean') return value ? '是' : '否'
  if (typeof value === 'number' && key.endsWith('Minor')) {
    const currency = typeof fields.currency === 'string' ? fields.currency : 'PKR'
    const digits = currencyDigits(currency)
    return new Intl.NumberFormat('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value / 10 ** digits)
  }
  if (key === 'gender' && typeof value === 'string') return ({male:'男',female:'女',other:'其他'} as Record<string,string>)[value] ?? '—'
  if (key === 'maritalStatus' && typeof value === 'string') return ({married:'已婚配',unmarried:'未婚配'} as Record<string,string>)[value] ?? '—'
  if (key === 'type' && value === 'identity-card') return '身份证'
  return value ?? '—'
}

const UserDetailPage = defineComponent({
  name: "UserDetailPage",
  inheritAttrs: false,
  setup() {
    const route = useRoute()
    const selectedVerification = ref('')
    const profile = ref<VerificationProfile>()
    const profileError = ref('')
    const profileBusy = ref(false)
    let profileRequest = 0
    const increases = ref<CreditIncrease[]>([])
    const creditLoading = ref(false)
    const creditError = ref('')
    let creditRequest = 0
    async function loadCreditHistory() {
      const request = ++creditRequest
      const id = String(route.params.id ?? '')
      increases.value = []
      creditError.value = ''
      creditLoading.value = !!id
      if (!id) return
      try {
        const result = await apiData<{items:CreditIncrease[]}>('users/' + encodeURIComponent(id) + '/credit-increases')
        if (request === creditRequest) increases.value = result.items
      } catch (error) {
        if (request === creditRequest) creditError.value = error instanceof Error ? error.message : '提额记录加载失败'
      } finally {
        if (request === creditRequest) creditLoading.value = false
      }
    }
    watch(() => route.params.id, loadCreditHistory, { immediate: true })
    async function loadProfile() {
      const request = ++profileRequest
      profile.value = undefined
      profileError.value = ''
      profileBusy.value = false
      if (!route.params.id || !canViewPage('/verification')) return
      profileBusy.value = true
      try {
        const data = await apiData<VerificationProfile>('demo/verification/' + encodeURIComponent(String(route.params.id)) + '/profile')
        if (request === profileRequest) profile.value = data
      } catch (error) {
        if (request === profileRequest) profileError.value = error instanceof Error ? error.message : '认证资料加载失败'
      } finally {
        if (request === profileRequest) profileBusy.value = false
      }
    }
    watch(() => [route.params.id, canViewPage('/verification')], () => {
      selectedVerification.value = ''
      void loadProfile()
    }, { immediate: true })

    return () => {
      const id = String(route.params.id ?? "")
      const user = users.find((u) => u.id === id)
      if (!user) return <p role="alert">用户不存在</p>

      const userApps = applications.filter((a) => a.userId === user.id)
      const history = verifications.filter((v) => v.userId === user.id)
      const verification = history.find(v => v.id === selectedVerification.value) ?? history[0]

      return (
        <>
          <div>
            <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/users" />}>
              <ArrowLeft data-icon="inline-start" /> 返回用户列表
            </Button>
          </div>
          <PageHeader title={user.phone} description={`用户编号 ${user.id} · 注册于 ${user.registeredAt}`} actions={
            <UserAccountActions key={user.id} userId={user.id} initialStatus={user.accountStatus}
              loanStatus={user.loanStatus} country={user.country === '—' ? '' : user.country} region={user.region}
              onUpdated={() => { void loadPageData(route.path) }} />
          } />

          <Tabs defaultValue="basic">
            <TabsList>
              <TabsTrigger value="basic">基本资料</TabsTrigger>
              <TabsTrigger value="cert">身份认证</TabsTrigger>
              <TabsTrigger value="loan">贷款信息</TabsTrigger>
              <TabsTrigger value="credit">提额记录</TabsTrigger>
              <TabsTrigger value="security">账户安全</TabsTrigger>
              <TabsTrigger value="activity">操作记录</TabsTrigger>
            </TabsList>

            <TabsContent value="basic">
              <UserLedgerMode key={id} userId={id} />
              <Card>
                <CardHeader>
                  <CardTitle class="text-sm">基本资料</CardTitle>
                </CardHeader>
                <CardContent>
                  <InfoGrid
                    cols={3}
                    items={[
                      { label: '真实姓名', value: user.name },
                      { label: '手机号码', value: user.phone },
                      { label: '手机型号', value: user.creditDevice },
                      { label: '初始额度', value: user.initialCreditMinor === null ? '—' : money(user.initialCreditMinor / 100) },
                      { label: '累计提额', value: money(user.creditIncreaseMinor / 100) },
                      { label: '所在国家', value: countryLabel(user.country) },
                      { label: '所在地区', value: user.region || '—' },
                      { label: '注册渠道', value: user.channel },
                      { label: '注册时间', value: user.registeredAt },
                    ]}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="credit">
              <Card>
                <CardHeader><CardTitle class="text-sm">提额记录</CardTitle></CardHeader>
                <CardContent class="space-y-3">
                  {user.unattributedCreditMinor > 0 && <p class="text-sm text-muted-foreground">历史额度增加 {money(user.unattributedCreditMinor / 100)}，缺少对应的订单记录。</p>}
                  {creditLoading.value ? <p role="status">正在加载提额记录…</p>
                    : creditError.value ? <div role="alert">{creditError.value} <Button variant="link" onClick={loadCreditHistory}>重试</Button></div>
                    : increases.value.length === 0 ? <p class="text-muted-foreground">暂无提额记录</p>
                    : <div class="overflow-x-auto">
                      <table class="w-full whitespace-nowrap text-left text-sm">
                        <thead><tr>{['贷款编号', '提额时间', '本次提额', '提额前额度', '提额后额度'].map(label => <th key={label} class="p-2">{label}</th>)}</tr></thead>
                        <tbody>{increases.value.map(row => <tr class="border-t" key={row.applicationCode}>
                          <td class="p-2">{row.applicationCode}</td>
                          <td class="p-2">{formatAdminTime(row.createdAt)}</td>
                          <td class="p-2">+{money(row.increaseMinor / 100)}</td>
                          <td class="p-2">{money(row.beforeMinor / 100)}</td>
                          <td class="p-2">{money(row.afterMinor / 100)}</td>
                        </tr>)}</tbody>
                      </table>
                    </div>}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="cert">
              <Card>
                <CardHeader>
                  <CardTitle class="text-sm">审核记录</CardTitle>
                </CardHeader>
                <CardContent class="space-y-4">
                  {canViewPage('/verification') && history.length > 1 && <label class="flex flex-wrap items-center gap-2 text-sm">
                    审核记录
                    <select class="rounded-md border p-2" value={verification?.id}
                      onChange={(event: Event) => { selectedVerification.value = (event.target as HTMLSelectElement).value }}>
                      {history.map(row => <option key={row.id} value={row.id}>{row.submittedAt} · {row.status} · #{row.id}</option>)}
                    </select>
                  </label>}
                  <InfoGrid
                    cols={3}
                    items={[
                      { label: '认证状态', value: <StatusBadge status={verification?.status ?? user.certStatus} /> },
                      { label: '证件姓名', value: verification?.userName ?? '—' },
                      { label: '证件类型', value: verification?.docType ?? '—' },
                      { label: '提交时间', value: verification?.submittedAt ?? '—' },

                      { label: '审核人员', value: verification?.reviewer ?? '—' },
                      { label: '审核原因', value: verification?.reason || '—' },
                    ]}
                  />
                  {canViewPage('/verification') && verification && <VerificationPhotos
                    key={verification.id} id={verification.id} kinds={verification.photoKinds} documentType={verification.docType} />}
                  {canViewPage('/verification') && !verification && <p class="text-sm text-muted-foreground">暂无审核记录</p>}
                </CardContent>
              </Card>
              <Card class="mt-4">
                <CardHeader><CardTitle class="text-sm">当前保存的认证资料</CardTitle></CardHeader>
                <CardContent class="space-y-5">
                  {!canViewPage('/verification') && <p class="text-sm text-muted-foreground">没有查看认证资料的权限</p>}
                  {profileBusy.value && <p role="status">正在加载认证资料</p>}
                  {profileError.value && <div class="flex items-center gap-2"><p role="alert">{profileError.value}</p><Button size="sm" variant="outline" onClick={loadProfile}>重试</Button></div>}
                  {profile.value && <section class="space-y-2">
                    <h3 class="text-sm font-semibold">钱包账户</h3>
                    {(profile.value.wallets?.length || profile.value.bankCard) ? <ul class="grid gap-3 sm:grid-cols-2">
                      {[...(profile.value.wallets ?? []).map(account=>({account, kind:'电子钱包'})), ...(profile.value.bankCard ? [{account:profile.value.bankCard, kind:'银行卡'}] : [])].map(({account, kind}, index)=><li key={String(route.params.id) + '/' + (account.revision || index)} class="space-y-2 rounded-lg border bg-muted/30 p-4">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <span class="text-sm font-semibold">{account.institution} <span class="text-xs font-normal text-muted-foreground">{kind}</span></span>
                          {account.default && <span class="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">默认收款</span>}
                        </div>
                        <span>{account.number || (account.last4 ? `•••• ${account.last4}` : '—')}</span>
                      </li>)}
                    </ul> : <p class="text-sm text-muted-foreground">未绑定收款账户</p>}
                  </section>}
                  {profile.value && <section class="space-y-2">
                    <h3 class="text-sm font-semibold">紧急联系人</h3>
                    <InfoGrid cols={2} items={[
                      {label:'联系人 1', value:[profile.value.emergency?.name, profile.value.emergency?.phone].filter(Boolean).join(' - ') || '未填写'},
                      {label:'联系人 2', value:[profile.value.emergency?.secondName, profile.value.emergency?.secondPhone].filter(Boolean).join(' - ') || '未填写'},
                    ]} />
                  </section>}
                  {profile.value && profileGroups.map(([title, group, labels]) => {
                    const fields = profile.value?.[group]
                    return <section key={group} class="space-y-2">
                      <h3 class="text-sm font-semibold">{title}</h3>
                      {fields ? <InfoGrid cols={3} items={Object.entries(labels).map(([key, label]) => ({
                        label, value: profileValue(key, fields[key], fields),
                      }))} /> : <p class="text-sm text-muted-foreground">未填写</p>}
                    </section>
                  })}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="loan">
              <Card>
                <CardHeader>
                  <CardTitle class="text-sm">贷款信息</CardTitle>
                </CardHeader>
                <CardContent class="flex flex-col gap-3">
                  <InfoGrid
                    cols={3}
                    items={[
                      { label: '当前贷款状态', value: <StatusBadge status={user.loanStatus} /> },
                      { label: '历史申请次数', value: userApps.length },
                      { label: '绑定设备', value: user.device },
                    ]}
                  />
                  <ul class="divide-y rounded-md border text-sm">
                    {userApps.length === 0 ? (
                      <li class="p-3 text-muted-foreground">暂无贷款申请记录</li>
                    ) : (
                      userApps.map((a) => (
                        <li key={a.id} class="flex flex-wrap items-center justify-between gap-2 p-3">
                          <span class="font-mono text-xs">{a.id}</span>
                          <span>{a.product}</span>
                          <span class="tabular-nums">{money(a.amount)}</span>
                          <span class="text-muted-foreground tabular-nums">{a.appliedAt}</span>
                          <StatusBadge status={a.status} />
                        </li>
                      ))
                    )}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="activity">
              <UserActivity key={user.id} userId={user.id} />
            </TabsContent>

            <TabsContent value="security">
              <Card>
                <CardHeader>
                  <CardTitle class="text-sm">账户安全</CardTitle>
                </CardHeader>
                <CardContent>
                  <InfoGrid
                    cols={3}
                    items={[
                      { label: '最近登录时间', value: user.lastLoginAt },
                      { label: '最近登录 IP', value: <span class="font-mono">{user.ip}</span> },
                      { label: '登录设备', value: user.device },
                      { label: '谷歌账户授权', value: <StatusBadge status={user.loanStatus === '无贷款' ? '—' : '已启用'} /> },
                      { label: '支付密码', value: '已设置' },
                      { label: '异常登录（30天）', value: '0 次' },
                    ]}
                  />
                </CardContent>
              </Card>
            </TabsContent>

          </Tabs>
        </>
      )
    }
  },
})

export default UserDetailPage
