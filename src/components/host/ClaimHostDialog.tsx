'use client'

import { useState, type FormEvent } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { BTN_PRIMARY, INPUT } from '@/components/ui/styles'
import { errorCode } from '@/lib/host-ui'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    wrongPin: 'Sai PIN',
    connection: 'Có lỗi kết nối, thử lại',
    title: 'Nhận quyền Host',
    label: 'PIN Host (4 số)',
    checking: 'Đang kiểm tra…',
  },
  en: {
    wrongPin: 'Wrong PIN',
    connection: 'Connection error, try again',
    title: 'Become host',
    label: 'Host PIN (4 digits)',
    checking: 'Checking…',
  },
})

interface Props {
  claim: (pin: string) => Promise<void>
  onClaimed: () => void
  onClose: () => void
}

/** Enter the 4-digit room PIN to take over host controls on this device. */
export function ClaimHostDialog({ claim, onClaimed, onClose }: Props) {
  const t = useTexts(T)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (pending || pin.length !== 4) return
    setPending(true)
    setError(null)
    try {
      await claim(pin)
      onClaimed()
    } catch (err) {
      setError(errorCode(err) === 'FORBIDDEN' ? t.wrongPin : t.connection)
      setPending(false)
    }
  }

  return (
    <Dialog title={t.title} onClose={onClose} width="max-w-sm">
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
        <label htmlFor="host-pin" className="text-lg font-semibold">
          {t.label}
        </label>
        <input
          id="host-pin"
          className={`${INPUT} font-display text-center text-4xl tracking-[0.4em]`}
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'host-pin-error' : undefined}
          autoFocus
        />
        {error && (
          <p id="host-pin-error" role="alert" className="font-bold text-crash">
            {error}
          </p>
        )}
        <button type="submit" className={BTN_PRIMARY} disabled={pending || pin.length !== 4}>
          {pending ? t.checking : t.title}
        </button>
      </form>
    </Dialog>
  )
}
