<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { ApiError, request, type User, type UserAction, type UserPage, type UserProfile, type UserStatus } from './api'

const emit = defineEmits<{ unauthorized: []; busy: [boolean] }>()
const emptyFilters = () => ({
  search: '', id: '', name: '', phone: '', email: '', country: '', region: '',
  from: '', to: '', verificationStatus: '', status: '', loanStatus: '',
})
const filters = ref(emptyFilters())
const applied = ref(emptyFilters())
const result = ref<UserPage>({ items: [], total: 0, page: 1, pageSize: 20 })
const pageCount = computed(() => Math.max(1, Math.ceil(result.value.total / result.value.pageSize)))
const selected = ref<User>()
const activities = ref<UserAction[]>([])
const moreActivities = ref(false)
const busy = ref(false)
const error = ref('')
const notice = ref('')
const profile = ref<UserProfile>()
const target = ref<UserStatus>()
const reason = ref('')
const detailHeading = ref<HTMLElement>()
let listTrigger: HTMLElement | null = null

const statusLabels: Record<UserStatus, string> = {
  active: '正常', disabled: '已禁用', restricted: '受限', closing: '注销中', closed: '已注销',
}
const verificationLabels: Record<string, string> = {
  unverified: '未认证', pending: '待审核', reviewing: '审核中', verified: '已认证', rejected: '未通过',
}
const loanLabels: Record<string, string> = {
  none: '无贷款', reviewing: '审核中', repaying: '还款中', overdue: '已逾期', settled: '已结清',
}
const fields: { key: keyof UserProfile; label: string; type: string; max: number }[] = [
  { key: 'realName', label: '实名姓名', type: 'text', max: 120 },
  { key: 'phone', label: '手机号码（含国际区号）', type: 'tel', max: 16 },
  { key: 'email', label: '邮箱', type: 'email', max: 254 },
  { key: 'country', label: '国家代码（如 CN）', type: 'text', max: 2 },
  { key: 'region', label: '地区', type: 'text', max: 100 },
]
const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Shanghai',
})
const showDate = (value: string | null) => value ? dateFormat.format(new Date(value)) : '—'
const display = (value: string) => value || '—'
const location = (user: User) => display([user.country, user.region].filter(Boolean).join(' / '))

async function run(action: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  emit('busy', true)
  error.value = ''
  notice.value = ''
  try {
    await action()
  } catch (err) {
    if (err instanceof ApiError && [401, 403].includes(err.status)) emit('unauthorized')
    error.value = err instanceof Error ? err.message : '请求失败，请重试'
  } finally {
    busy.value = false
    emit('busy', false)
  }
}

async function loadUsers(page: number, values = applied.value) {
  const params = new URLSearchParams({ page: String(page) })
  for (const [key, value] of Object.entries(values)) {
    if (value.trim()) params.set(key, value.trim())
  }
  result.value = await request<UserPage>('users?' + params)
  applied.value = { ...values }
}

function reset() {
  filters.value = emptyFilters()
  return run(() => loadUsers(1, filters.value))
}

async function loadActions(id: number, before = 0) {
  const page = await request<{ items: UserAction[]; hasMore: boolean }>('users/' + id + '/actions?before=' + before)
  activities.value = before ? [...activities.value, ...page.items] : page.items
  moreActivities.value = page.hasMore
}

function openUser(id: number, event: MouseEvent) {
  listTrigger = event.currentTarget as HTMLElement | null
  return run(async () => {
    const user = await request<User>('users/' + id)
    await loadActions(id)
    selected.value = user
    await nextTick()
    detailHeading.value?.focus()
  })
}

async function closeUser() {
  cancelEdit()
  selected.value = undefined
  error.value = ''
  notice.value = ''
  await nextTick()
  listTrigger?.focus()
}

function editProfile(user: User) {
  profile.value = {
    realName: user.realName, phone: user.phone, email: user.email, country: user.country, region: user.region,
  }
  target.value = undefined
  reason.value = ''
}

function setTarget(status: UserStatus) {
  target.value = status
  profile.value = undefined
  reason.value = ''
}

function cancelEdit() {
  profile.value = undefined
  target.value = undefined
  reason.value = ''
}

function save(user: User) {
  return run(async () => {
    if (!reason.value.trim()) {
      error.value = '请填写操作原因'
      return
    }
    const path = 'users/' + user.id
    await request(path + (profile.value ? '/profile' : '/status'), 'PATCH', {
      ...(profile.value ?? { status: target.value }),
      reason: reason.value.trim(),
    })
    cancelEdit()
    selected.value = await request<User>(path)
    await loadActions(user.id)
    await loadUsers(result.value.page)
    if (result.value.page > pageCount.value) await loadUsers(pageCount.value)
    notice.value = '操作已保存'
  })
}

function changes(entry: UserAction) {
  if (entry.action === 'status') {
    return [{ key: 'status', label: '账户状态', before: statusLabels[entry.before.status as UserStatus], after: statusLabels[entry.after.status as UserStatus] }]
  }
  return fields.filter(field => entry.before[field.key] !== entry.after[field.key]).map(field => ({
    key: field.key, label: field.label, before: display(entry.before[field.key]), after: display(entry.after[field.key]),
  }))
}

onMounted(() => run(() => loadUsers(1)))
</script>

<template>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p v-if="notice" class="notice" role="status">{{ notice }}</p>
  <template v-if="!selected">
    <form class="filters" aria-label="用户筛选" @submit.prevent="run(() => loadUsers(1, filters))">
      <label>用户编号<input v-model.trim="filters.id" inputmode="numeric" pattern="[0-9]+" placeholder="输入编号"></label>
      <label>用户名<input v-model.trim="filters.search" placeholder="输入用户名"></label>
      <label>用户姓名<input v-model.trim="filters.name" placeholder="输入实名姓名"></label>
      <label>手机号码<input v-model.trim="filters.phone" placeholder="输入手机号"></label>
      <label>邮箱<input v-model.trim="filters.email" placeholder="输入邮箱"></label>
      <label>国家代码<input v-model.trim="filters.country" maxlength="2" placeholder="如 CN"></label>
      <label>地区<input v-model.trim="filters.region" placeholder="输入地区"></label>
      <label>注册开始日期<input v-model="filters.from" type="date" :max="filters.to || undefined"></label>
      <label>注册结束日期<input v-model="filters.to" type="date" :min="filters.from || undefined"></label>
      <label>认证状态<select v-model="filters.verificationStatus"><option value="">全部</option><option v-for="(label, key) in verificationLabels" :key="key" :value="key">{{ label }}</option></select></label>
      <label>贷款状态<select v-model="filters.loanStatus"><option value="">全部</option><option v-for="(label, key) in loanLabels" :key="key" :value="key">{{ label }}</option></select></label>
      <label>账户状态<select v-model="filters.status"><option value="">全部</option><option v-for="(label, key) in statusLabels" :key="key" :value="key">{{ label }}</option></select></label>
      <div class="form-actions">
        <button class="primary" :disabled="busy">查询</button>
        <button type="button" :disabled="busy" @click="reset">重置</button>
      </div>
    </form>

    <div class="table-wrap" :aria-busy="busy">
      <table aria-label="注册用户列表">
        <thead><tr><th>用户编号</th><th>用户姓名</th><th>手机号码</th><th>注册时间</th><th>国家地区</th><th>认证状态</th><th>贷款状态</th><th>账户状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="user in result.items" :key="user.id">
            <td class="number">{{ user.id }}</td>
            <td><strong>{{ display(user.realName) }}</strong><small>{{ user.username }}</small></td>
            <td>{{ display(user.phone) }}</td>
            <td>{{ showDate(user.createdAt) }}</td>
            <td>{{ location(user) }}</td>
            <td><span class="status" :data-status="user.verificationStatus">{{ verificationLabels[user.verificationStatus] }}</span></td>
            <td><span class="status" :data-status="user.loanStatus">{{ loanLabels[user.loanStatus] }}</span></td>
            <td><span class="status" :data-status="user.status">{{ statusLabels[user.status] }}</span></td>
            <td><button class="link" :disabled="busy" @click="openUser(user.id, $event)">查看详情</button></td>
          </tr>
          <tr v-if="!result.items.length"><td colspan="9" class="empty">{{ busy ? '正在加载用户' : error ? '用户列表加载失败' : '暂无匹配用户' }}</td></tr>
        </tbody>
      </table>
    </div>
    <nav class="pagination" aria-label="用户列表分页">
      <span>共 {{ result.total }} 条 · 第 {{ result.page }} / {{ pageCount }} 页</span>
      <button :disabled="busy || result.page <= 1" @click="run(() => loadUsers(result.page - 1))">上一页</button>
      <button :disabled="busy || result.page >= pageCount" @click="run(() => loadUsers(result.page + 1))">下一页</button>
    </nav>
  </template>
  <section v-else class="detail" :aria-busy="busy">
    <button class="link" :disabled="busy" @click="closeUser">← 返回用户列表</button>
    <div class="detail-header">
      <h2 ref="detailHeading" tabindex="-1">{{ selected.realName || selected.username }} <span class="number">#{{ selected.id }}</span></h2>
      <span class="status" :data-status="selected.status">{{ statusLabels[selected.status] }}</span>
    </div>
    <div class="detail-grid">
      <section>
        <h3>基本资料</h3>
        <dl>
          <dt>用户编号</dt><dd>{{ selected.id }}</dd><dt>用户名</dt><dd>{{ selected.username }}</dd>
          <dt>姓名</dt><dd>{{ display(selected.realName) }}</dd><dt>手机号码</dt><dd>{{ display(selected.phone) }}</dd>
          <dt>邮箱</dt><dd>{{ display(selected.email) }}</dd><dt>国家地区</dt><dd>{{ location(selected) }}</dd>
          <dt>注册时间</dt><dd>{{ showDate(selected.createdAt) }}</dd>
        </dl>
      </section>
      <section>
        <h3>身份认证</h3>
        <dl><dt>认证状态</dt><dd>{{ verificationLabels[selected.verificationStatus] }}</dd></dl>
        <p class="muted">证件类型、认证时间、审核结果及失败原因待接入身份认证记录。</p>
      </section>
      <section>
        <h3>贷款信息</h3>
        <dl><dt>贷款状态</dt><dd>{{ loanLabels[selected.loanStatus] }}</dd></dl>
        <p class="muted">申请、放款、余额、还款和逾期明细待接入贷款及账单记录。</p>
      </section>
      <section>
        <h3>账户安全</h3>
        <dl>
          <dt>最近登录</dt><dd>{{ showDate(selected.lastLoginAt) }}</dd>
          <dt>登录 IP</dt><dd>{{ display(selected.lastLoginIp) }}</dd>
          <dt>登录设备</dt><dd>{{ display(selected.lastLoginDevice) }}</dd>
        </dl>
        <p class="muted">登录异常和风险标记待接入风控记录。</p>
      </section>
    </div>
    <section class="detail-panel">
      <h3>账户操作</h3>
      <div v-if="selected.status !== 'closed'" class="form-actions">
        <button :disabled="busy" @click="editProfile(selected)">编辑资料</button>
        <template v-if="selected.status === 'closing'">
          <button :disabled="busy" class="danger" @click="setTarget('closed')">批准注销</button>
          <button :disabled="busy" @click="setTarget('active')">驳回注销</button>
        </template>
        <template v-else>
          <button v-if="selected.status === 'active'" :disabled="busy" @click="setTarget('restricted')">限制账户</button>
          <button v-if="selected.status === 'restricted' || selected.status === 'disabled'" :disabled="busy" @click="setTarget('active')">{{ selected.status === 'restricted' ? '解除限制' : '恢复账户' }}</button>
          <button v-if="selected.status !== 'disabled'" :disabled="busy" class="danger" @click="setTarget('disabled')">禁用账户</button>
        </template>
      </div>
      <p v-else class="muted">账户已注销。</p>
      <form v-if="profile || target" class="edit-form" @submit.prevent="save(selected)">
        <h4>{{ profile ? '编辑资料' : '将账户设为' + statusLabels[target!] }}</h4>
        <div v-if="profile" class="profile-fields">
          <label v-for="field in fields" :key="field.key">{{ field.label }}
            <input v-model="profile[field.key]" :type="field.type" :maxlength="field.max"
              :readonly="field.key === 'realName' && selected.verificationStatus === 'verified'">
          </label>
        </div>
        <label>操作原因<textarea v-model="reason" required maxlength="500" rows="3"></textarea></label>
        <div class="form-actions">
          <button class="primary" :disabled="busy">确认保存</button>
          <button type="button" :disabled="busy" @click="cancelEdit">取消</button>
        </div>
      </form>
    </section>
    <section class="detail-panel">
      <h3>操作记录</h3>
      <p v-if="!activities.length" class="muted">暂无操作记录</p>
      <article v-for="entry in activities" :key="entry.id" class="activity">
        <header><strong>{{ entry.action === 'status' ? '账户状态变更' : '资料修改' }}</strong><span>{{ entry.admin }} · {{ showDate(entry.at) }}</span></header>
        <p>{{ entry.reason }}</p>
        <ul><li v-for="change in changes(entry)" :key="change.key">{{ change.label }}：{{ change.before }} → {{ change.after }}</li></ul>
      </article>
      <button v-if="moreActivities" :disabled="busy" @click="run(() => loadActions(selected!.id, activities[activities.length - 1].id))">加载更多记录</button>
    </section>
  </section>
</template>

<style scoped>
.filters, .profile-fields { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px 16px; }
.filters { padding: 20px; background: #f5f8fb; border: 1px solid #e0e8ef; border-radius: 10px; }
label { display: grid; gap: 5px; font-size: .875rem; font-weight: 600; }
input, select, textarea { width: 100%; min-width: 0; box-sizing: border-box; font-weight: 400; }
select, textarea { font: inherit; padding: 7px 10px; color: #172540; border: 1px solid #a4aec0; border-radius: 7px; background: white; }
.form-actions, .detail-header, .pagination { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.filters .form-actions { grid-column: 1 / -1; }
.table-wrap { overflow-x: auto; margin-top: 20px; border: 1px solid #e0e8ef; border-radius: 10px; }
table { width: 100%; border-collapse: collapse; white-space: nowrap; font-size: .875rem; }
th, td { padding: 12px 10px; border-bottom: 1px solid #e5ebf1; text-align: left; }
th { background: #f5f8fb; }
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: #fafcff; }
td small { display: block; margin-top: 2px; color: #52637b; }
.empty { text-align: center; padding: 28px; }
.number { font-variant-numeric: tabular-nums; color: #52637b; }
.pagination { justify-content: flex-end; margin-top: 16px; }
.link { border-color: transparent; color: #21518a; background: transparent; padding-inline: 5px; }
.link:hover { text-decoration: underline; }
.status { display: inline-block; padding: 2px 8px; border-radius: 5px; font-size: .8125rem; background: #eef2f6; color: #485973; }
.status:is([data-status=active], [data-status=verified], [data-status=settled]) { color: #166042; background: #e5f4ec; }
.status:is([data-status=pending], [data-status=reviewing], [data-status=restricted], [data-status=closing], [data-status=repaying]) { color: #785313; background: #fff3d9; }
.status:is([data-status=disabled], [data-status=overdue], [data-status=rejected]) { color: #9e293d; background: #fdebf0; }
.detail-header { margin-block: 8px 16px; }
h2, h3, h4 { margin: 0 0 10px; }
.detail-header h2 { margin: 0; }
.detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.detail-grid section, .detail-panel { border: 1px solid #e0e8ef; border-radius: 10px; padding: 16px; }
.detail-panel { margin-top: 14px; }
dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 7px 16px; margin: 0; }
dt, .muted, .activity header span { color: #52637b; }
dd { margin: 0; overflow-wrap: anywhere; }
.muted, .activity { font-size: .875rem; }
.notice { color: #166042; }
.danger { color: #a5293e; border-color: #d6a2ad; }
.edit-form { display: grid; gap: 12px; margin-top: 14px; padding-top: 14px; border-top: 1px solid #e0e8ef; }
.activity { padding: 10px 0; border-top: 1px solid #e0e8ef; overflow-wrap: anywhere; }
.activity header { justify-content: flex-start; }
.activity p, .activity ul { margin: 6px 0; }
@media (max-width: 950px) { .filters, .profile-fields { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 650px) { .filters, .profile-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); } .detail-grid { grid-template-columns: 1fr; } }
</style>
