'use client'

import { useState, type ReactElement, type ReactNode } from 'react'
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

export function ActionDialog({
  trigger,
  title,
  description,
  confirmLabel = '确认',
  destructive,
  requireReason,
  reasonLabel = '操作原因',
  children,
  onConfirm,
}: {
  trigger: ReactElement
  title: string
  description?: string
  confirmLabel?: string
  destructive?: boolean
  requireReason?: boolean
  reasonLabel?: string
  children?: ReactNode
  onConfirm?: (reason: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)
  const invalid = requireReason && reason.trim().length === 0

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) {
          setReason('')
          setTouched(false)
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
        <div className="flex flex-col gap-2">
          <Label htmlFor="action-reason">
            {reasonLabel}
            {requireReason ? <span className="text-destructive">*</span> : <span className="text-muted-foreground">（选填）</span>}
          </Label>
          <Textarea
            id="action-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder="请输入原因，将记录至操作日志"
            aria-invalid={touched && invalid ? true : undefined}
          />
          {touched && invalid ? <p className="text-xs text-destructive">必须填写{reasonLabel}</p> : null}
          <p className="text-xs text-muted-foreground">系统将记录操作人员、操作时间、修改前后内容及操作原因。</p>
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>取消</DialogClose>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            onClick={() => {
              setTouched(true)
              if (invalid) return
              onConfirm?.(reason)
              setOpen(false)
              setReason('')
              setTouched(false)
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
