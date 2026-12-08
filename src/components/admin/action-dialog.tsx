import { defineComponent, shallowRef, type VNode, type VNodeChild } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { canOperatePage } from '@/lib/admin-auth'

export const ActionDialog = defineComponent({
  name: "ActionDialog",
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    const openState = shallowRef(false)
    const pending = shallowRef(false)
    const setOpen = (next: typeof openState.value | ((previous: typeof openState.value) => typeof openState.value)) => {
      openState.value = typeof next === "function" ? next(openState.value) : next
    }
    const reasonState = shallowRef('')
    const setReason = (next: typeof reasonState.value | ((previous: typeof reasonState.value) => typeof reasonState.value)) => {
      reasonState.value = typeof next === "function" ? next(reasonState.value) : next
    }
    const touchedState = shallowRef(false)
    const setTouched = (next: typeof touchedState.value | ((previous: typeof touchedState.value) => typeof touchedState.value)) => {
      touchedState.value = typeof next === "function" ? next(touchedState.value) : next
    }

    function render({
  trigger,
  title,
  description,
  confirmLabel = '确认',
  destructive,
  hideReason,
  requireReason,
  reasonLabel = '操作原因',
  children,
  onConfirm,
}: {
  trigger: VNode
  title: string
  description?: string
  confirmLabel?: string
  destructive?: boolean
  hideReason?: boolean
  requireReason?: boolean
  reasonLabel?: string
  children?: VNodeChild
  onConfirm?: (reason: string) => void | Promise<void>
}) {
      const open = openState.value
      const reason = reasonState.value
      const touched = touchedState.value
      const showReason = requireReason && !hideReason
      const invalid = showReason && reason.trim().length === 0

      return (
        <Dialog
          open={open}
          onOpenChange={(o: boolean) => {
            if (pending.value) return
            setOpen(o)
            if (!o) {
              setReason('')
              setTouched(false)
            }
          }}
        >
          <DialogTrigger render={trigger} />
          <DialogContent class="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              {description ? <DialogDescription>{description}</DialogDescription> : null}
            </DialogHeader>
            {children}
            {showReason ? <div class="flex flex-col gap-2">
              <Label for="action-reason">
                {reasonLabel}
                {requireReason ? <span class="text-destructive">*</span> : <span class="text-muted-foreground">（选填）</span>}
              </Label>
              <Textarea
                id="action-reason" maxlength={500} disabled={pending.value}
                value={reason}
                onValueChange={setReason}
                onBlur={() => setTouched(true)}
                placeholder="请输入原因，将记录至操作日志"
                aria-invalid={touched && invalid ? true : undefined}
              />
              {touched && invalid ? <p class="text-xs text-destructive">必须填写{reasonLabel}</p> : null}
              <p class="text-xs text-muted-foreground">系统将记录操作人员、操作时间、修改前后内容及操作原因。</p>
            </div> : null}
            <DialogFooter>
              <DialogClose render={<Button variant="outline" disabled={pending.value} />}>取消</DialogClose>
              <Button
                variant={destructive ? 'destructive' : 'default'}
                disabled={pending.value}
                onClick={async () => {
                  setTouched(true)
                  if (invalid || pending.value) return
                  pending.value=true
                  try {
                    await onConfirm?.(reason)
                    setOpen(false)
                    setReason('')
                    setTouched(false)
                  } catch(error) {
                    ElMessage.error(error instanceof Error?error.message:'操作失败')
                  } finally { pending.value=false }
                }}
              >
                {confirmLabel}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )
    }
    return () => canOperatePage() ? render({ ...attrs, children: slots.default?.() } as never) : null
  },
})
