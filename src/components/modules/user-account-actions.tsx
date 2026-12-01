import { defineComponent, shallowRef } from 'vue'
import { Ban, ShieldCheck, UserMinus } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { ActionDialog } from '@/components/admin/action-dialog'
import { StatusBadge } from '@/components/admin/shared'

export const UserAccountActions = defineComponent({
  name: "UserAccountActions",
  inheritAttrs: false,
  setup(_, { attrs }) {
    const { initialStatus } = attrs as { initialStatus: string }
    const statusState = shallowRef(initialStatus)
    const setStatus = (next: typeof statusState.value | ((previous: typeof statusState.value) => typeof statusState.value)) => {
      statusState.value = typeof next === "function" ? next(statusState.value) : next
    }

    function render({ initialStatus }: { initialStatus: string }) {
      const status = statusState.value
      return (
        <div class="flex flex-wrap items-center gap-2" aria-live="polite">
          <span class="text-sm text-muted-foreground">账户状态</span>
          <StatusBadge status={status} />
          {status === '受限' ? (
            <ActionDialog
              trigger={
                <Button variant="outline" size="sm">
                  <ShieldCheck data-icon="inline-start" /> 解除限制
                </Button>
              }
              title="解除账户限制"
              description="解除后用户可正常登录、申请贷款。"
              hideReason
              onConfirm={() => setStatus('正常')}
            />
          ) : (
            <ActionDialog
              trigger={
                <Button variant="outline" size="sm">
                  <Ban data-icon="inline-start" /> 限制账户
                </Button>
              }
              title="限制账户功能"
              description="限制后用户无法发起新的贷款申请，已有借款不受影响。"
              hideReason
              destructive
              confirmLabel="确认限制"
              onConfirm={() => setStatus('受限')}
            />
          )}
          <ActionDialog
            trigger={
              <Button variant="destructive" size="sm">
                <UserMinus data-icon="inline-start" /> 注销处理
              </Button>
            }
            title="处理注销申请"
            description="存在未结清借款的用户不可完成注销，系统将保留必要的合规记录。"
            hideReason
            destructive
            confirmLabel="确认注销"
            onConfirm={() => setStatus('注销中')}
          />
        </div>
      )
    }
    return () => render(attrs as never)
  },
})
