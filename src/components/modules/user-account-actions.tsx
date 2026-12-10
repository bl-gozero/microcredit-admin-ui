import { defineComponent, ref, watch } from 'vue'
import { Ban, ShieldCheck, UserMinus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'
import { apiData } from '@/lib/admin-auth'
import { countryOptions } from '@/lib/page-data'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const UserAccountActions = defineComponent({
  name: "UserAccountActions",
  inheritAttrs: false,
  props: {
    userId: { type: String, required: true },
    initialStatus: { type: String, required: true },
    loanStatus: { type: String, required: true },
    country: { type: String, required: true },
    region: { type: String, required: true },
  },
  emits: ['updated'],
  setup(props, { emit }) {
    const statusState = ref(props.initialStatus)
    const country = ref('')
    const region = ref('')
    watch(() => props.initialStatus, status => { statusState.value = status })

    async function update(target:string, display:string, reason:string) {
      await apiData('users/'+encodeURIComponent(props.userId)+'/status','PATCH',{status:target,reason:reason.trim()})
      statusState.value = display
      emit('updated')
    }

    async function saveProfile(reason: string) {
      await apiData('users/'+encodeURIComponent(props.userId)+'/profile','PATCH',{
        country:country.value, region:region.value.trim(), reason:reason.trim(),
      })
      emit('updated')
    }

    return () => {
      const status = statusState.value
      const closureHint = status === '已注销' ? '账户已注销'
        : ['审核中', '还款中', '已逾期'].includes(props.loanStatus) ? '账户仍有未完成的贷款业务'
        : ''
      return (
        <div class="flex flex-wrap items-center gap-2" aria-live="polite">
          <span class="text-sm text-muted-foreground">账户状态</span>
          <StatusBadge status={status} />
          {status !== '已注销' && <ActionDialog
            trigger={<Button variant="outline" size="sm" onClick={() => {
              country.value = props.country
              region.value = props.region
            }}>编辑资料</Button>}
            title="编辑用户资料"
            confirmLabel="保存"
            requireReason
            onConfirm={saveProfile}
          >
            <Label class="grid gap-2">所在国家
              <select class="h-9 rounded-md border bg-background px-3" value={country.value}
                onChange={(event: Event) => { country.value = (event.target as HTMLSelectElement).value }}>
                <option value="">未设置</option>
                {props.country && !countryOptions.value.some(option => option.value === props.country) &&
                  <option value={props.country}>{props.country}</option>}
                {countryOptions.value.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </Label>
            <Label class="grid gap-2">所在地区
              <Input maxlength={100} value={region.value} onValueChange={(value: string) => { region.value = value }} />
            </Label>
          </ActionDialog>}
          {status === '受限' ? (
            <ActionDialog
              trigger={
                <Button variant="outline" size="sm">
                  <ShieldCheck data-icon="inline-start" /> 解除限制
                </Button>
              }
              title="解除账户限制"
              description="解除后用户可正常登录、申请贷款。"
              requireReason
              onConfirm={(reason:string) => update('active','正常',reason)}
            />
          ) : status === '正常' ? (
            <ActionDialog
              trigger={
                <Button variant="outline" size="sm">
                  <Ban data-icon="inline-start" /> 限制账户
                </Button>
              }
              title="限制账户功能"
              description="限制后用户无法发起新的贷款申请，已有借款不受影响。"
              requireReason
              destructive
              confirmLabel="确认限制"
              onConfirm={(reason:string) => update('restricted','受限',reason)}
            />
          ) : null}
          {closureHint ? (
            <>
              <Button variant="destructive" size="sm" disabled>
                <UserMinus data-icon="inline-start" /> 注销处理
              </Button>
              <span class="text-sm text-muted-foreground">{closureHint}</span>
            </>
          ) : <ActionDialog
            trigger={
              <Button variant="destructive" size="sm">
                <UserMinus data-icon="inline-start" /> 注销处理
              </Button>
            }
            title="注销用户账号"
            description="注销后用户将退出登录，无法再次登录。用户资料及业务记录仍可在后台查看。"
            requireReason
            destructive
            confirmLabel="确认注销"
            onConfirm={(reason:string) => update('closed','已注销',reason)}
          />}
        </div>
      )
    }
  },
})
