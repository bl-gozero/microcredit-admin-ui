import { defineComponent, onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { InfoGrid, StatusBadge } from '@/components/admin/shared'
import { apiData } from '@/lib/admin-auth'
import { formatAdminTime, parseAPITime } from '@/lib/admin-time'

type DeviceView = {
  source: 'none' | 'unknown' | 'live' | 'callback' | 'local'
  activation?: 'inactive' | 'pending' | 'active' | 'failed' | 'unknown'
  refreshable: boolean
  control?: string
  lock?: string
  activatedAt?: string
  lockAt?: string
  completedAt?: string
  lastOnline?: string
  recordedAt?: string
  warning?: string
}

const controls = new Map([
  ['UNCONTROLLED', '未管控'],
  ['CONTROL_PENDING', '待管控'], ['CONTROLLING', '管控中'],
  ['CONTROL_FAILED', '管控失败'], ['CONTROL_REJECTED', '管控被拒绝'],
  ['CONTROL_FINISHED', '已解除管控'], ['CONTROL_TERMINATED', '管控已终止'],
])
const locks = new Map([['LOCKED', '已锁机'], ['UNLOCKED', '已解锁']])
const activationLabels = { inactive: '未激活', pending: '激活中', active: '已激活', failed: '激活失败', unknown: '待核实' }
const badge = (status?: string) => status ? <StatusBadge status={status}/> : '—'
const time = (value?: string) => value?.startsWith('0001-') ? '—' : formatAdminTime(value)

export const DeviceStatus = defineComponent({
  props: { id: { type: Number, required: true } },
  setup(props) {
    const device = ref<DeviceView>()
    const busy = ref(false)
    const warning = ref('')
    async function refresh() {
      if (busy.value) return
      busy.value = true
      try {
        const result = await apiData<DeviceView>(`applications/${props.id}/device-status`)
        const previous = device.value
        warning.value = result.warning || ''
        // An older activation callback must not overwrite a newer successful query.
        if (result.warning && previous?.recordedAt &&
            (!result.recordedAt || parseAPITime(previous.recordedAt) >= parseAPITime(result.recordedAt))) {
          device.value = { ...previous, refreshable: result.refreshable }
        } else {
          device.value = result
        }
      } catch (error) {
        warning.value = error instanceof Error ? error.message : '设备状态查询失败'
      } finally {
        busy.value = false
      }
    }
    onMounted(refresh)
    return () => {
      const d = device.value
      const history = !!warning.value || busy.value
      const label = history && d?.recordedAt ? '上次' : ''
      const control = controls.get(d?.control || '') ?? (d?.activation === 'pending' ? '待管控' : d?.activation === 'failed' ? '待核实' : undefined)
      const lock = d?.lock === 'UNLOCKED' && d.control === 'CONTROLLING' ? '未锁机' : locks.get(d?.lock || '')
      return <section class="flex flex-col gap-2" aria-busy={busy.value}>
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold">锁机信息</h3>
          {(d?.refreshable || (!d && warning.value)) && <Button size="sm" variant="outline" disabled={busy.value} onClick={refresh}>
            {busy.value ? '查询中…' : '刷新设备状态'}
          </Button>}
        </div>
        {warning.value && !busy.value && <p role="alert" class="text-sm text-amber-700">
          当前状态未确认，{warning.value}
        </p>}
        {d?.source === 'none' ? <p class="text-sm text-muted-foreground">未接入</p> :
          d ? <InfoGrid items={[
            { label: label+'激活状态', value: badge(d.activation && activationLabels[d.activation]) },
            { label: label+'管控状态', value: badge(control) },
            { label: label+'锁机状态', value: badge(lock) },
            { label: '设备激活时间', value: time(d.activatedAt) },
            { label: '预计锁机时间', value: time(d.lockAt) },
            { label: '管控结束时间', value: time(d.completedAt) },
            { label: '最后联网时间', value: time(d.lastOnline) },
            { label: d.source === 'callback' ? '历史回调时间' : '最后查询时间', value: time(d.recordedAt) },
          ]}/> : busy.value && <p role="status" class="text-sm text-muted-foreground">正在查询设备状态</p>}
      </section>
    }
  },
})
