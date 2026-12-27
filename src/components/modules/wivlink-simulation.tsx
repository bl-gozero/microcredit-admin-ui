import { defineComponent, ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { apiData, canOperatePage } from '@/lib/admin-auth'
import { Button } from '@/components/ui/button'
import { ActionDialog } from '@/components/admin/action-dialog'

interface Pilot {
  code: string
  revision: number
  signed: boolean
  signedAt: string
  fundedAt: string
  control: string
  funded: boolean
  cancelled: boolean
  settled: boolean
  locked: boolean
  due: string
  lockAt: string
  amount: number
  pending: string
  error: string
  history: { actor: number; at: string; action: string; reason?: string; control: string; locked: boolean; code: string }[]
}

const path = 'disbursements/wivlink-simulation'
const phases: Record<string, string> = {
  UNCONTROLLED: '待签约', CONTROL_PENDING: '激活待确认', CONTROL_FAILED: '激活失败',
  CONTROLLING: '管控中', CONTROL_FINISHED: '管控完成', CONTROL_TERMINATED: '已终止管控',
}
const actions: Record<string, string> = {
  create: '创建待签测试单', sign: '签约并模拟激活', 'sign-timeout': '签约后激活超时', 'sign-fail': '签约后激活失败',
  retry: '重试激活', activated: '模拟激活成功通知', rejected: '模拟激活拒绝通知',
  fund: '模拟放款', lock: '模拟已锁状态', extend: '展期 7 天并模拟已解锁', 'extend-locked': '展期 7 天仍锁定',
  'sync-unlocked': '查单确认已解锁', settle: '模拟结清并解除', 'settle-denied': '结清后解除被拒', 'settle-timeout': '结清后解除超时',
  release: '强制解除', 'release-denied': '强制解除被拒', 'release-timeout': '强制解除超时',
  'query-success': '查单确认成功', 'query-failed': '查单确认失败',
}

function scenarios(o: Pilot) {
  if (!o.code || ['CONTROL_FINISHED', 'CONTROL_TERMINATED'].includes(o.control)) return ['create']
  if (o.pending) return ['query-success', 'query-failed']
  if (o.control === 'CONTROL_PENDING') return ['activated', 'rejected']
  if (o.control !== 'CONTROLLING') return []
  const choices = []
  if (!o.funded && !o.cancelled) choices.push('fund')
  if (o.funded && !o.settled) {
    if (o.locked) choices.push('extend-locked', 'sync-unlocked')
    else choices.push('lock')
    choices.push('extend', 'settle', 'settle-denied', 'settle-timeout')
  }
  return choices.concat('release', 'release-denied', 'release-timeout')
}

export const WivlinkSimulation = defineComponent({
  setup() {
    const order = ref<Pilot>()
    const busy = ref(false)
    const problem = ref('')
    async function run(action = '', reason = '', expected = order.value) {
      if (busy.value) return
      busy.value = true
      problem.value = ''
      try {
        order.value = action && expected
          ? await apiData<Pilot>(path, 'POST', { code: expected.code, revision: expected.revision, action, reason })
          : await apiData<Pilot>(path)
      } catch (e) {
        problem.value = e instanceof Error ? e.message : '读取失败'
        ElMessage.error(problem.value)
      } finally {
        busy.value = false
      }
    }
    onMounted(() => void run())
    return () => {
      const o = order.value
      return <section class="flex flex-col gap-3 p-4">
        <p>本地模拟 · 仅操作内存测试单，重启 API 后清空。不会向设备或支付渠道发送指令。</p>
        <Button class="self-start" disabled={busy.value} onClick={() => run()}>刷新测试单</Button>
        {problem.value && <p role="alert">{problem.value}。请确认测试 API 已启用 WIVLINK_MOCK_USER_ID。</p>}
        {o && o.code && <div class="grid gap-2 break-all">
          <strong>{o.code} · #{o.revision} · {phases[o.control]} · {o.locked ? '已锁定' : '已解锁'}</strong>
          <p>合同{o.signed ? '已签' : '未签'} · {o.cancelled ? '放款已停止' : o.settled ? '已结清' : o.funded ? '已模拟放款' : '未放款'} · 应还 Rs {o.amount}</p>
          {o.signed && <p>签约时间 {o.signedAt} {o.funded && ' · 模拟放款时间 ' + o.fundedAt}</p>}
          {!o.due.startsWith('0001') && <p>还款截止 {o.due} · 预设锁定 {o.lockAt}</p>}
          {o.error && <p role="alert" class="text-destructive">{o.error}</p>}
          {!o.signed && <p>请在测试账号的「Wivlink 联调」中模拟签署合同，再刷新本页。</p>}
        </div>}
        {o && canOperatePage('/disbursements') && <div class="flex flex-wrap gap-2">
          {scenarios(o).map(action => action.startsWith('release') ?
            <ActionDialog key={o.code + o.revision + action} title={actions[action]} requireReason destructive
              description={o.code + ' · 仅模拟解除设备管控，借款账务独立保留。未放款的订单将停止放款。'}
              trigger={<Button disabled={busy.value} variant="outline">{actions[action]}</Button>}
              onConfirm={(reason: string) => run(action, reason, o)} /> :
            <Button key={action} disabled={busy.value} onClick={() => run(action, '', o)}>{actions[action]}</Button>)}
        </div>}
        {o?.history?.slice().reverse().map(event =>
          <p key={event.code + event.at + event.action} class="text-xs break-all">
            {event.at} · {event.code} · 账号 {event.actor} · {actions[event.action]} · {phases[event.control]} · {event.locked ? '已锁定' : '已解锁'} {event.reason}
          </p>)}
      </section>
    }
  },
})
