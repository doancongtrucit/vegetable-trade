'use client'

import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'
import { Dialog } from './Dialog'
import { BTN_DANGER, BTN_PAPER } from './styles'

const T = texts({
  vi: { cancel: 'Huỷ' },
  en: { cancel: 'Cancel' },
})

interface Props {
  title: string
  message: string
  confirmLabel: string
  pending?: boolean
  onConfirm: () => void
  onClose: () => void
}

/** Second step for destructive actions. */
export function ConfirmDialog({ title, message, confirmLabel, pending, onConfirm, onClose }: Props) {
  const t = useTexts(T)
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="mb-6 text-lg">{message}</p>
      <div className="flex justify-end gap-3">
        <button type="button" className={BTN_PAPER} onClick={onClose}>
          {t.cancel}
        </button>
        <button type="button" className={BTN_DANGER} disabled={pending} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
