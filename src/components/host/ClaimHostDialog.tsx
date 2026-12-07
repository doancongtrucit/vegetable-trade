'use client'

import { useState, type FormEvent } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { BTN_PRIMARY, INPUT } from '@/components/ui/styles'
import { errorCode } from '@/lib/host-ui'

interface Props {
  claim: (pin: string) => Promise<void>
  onClaimed: () => void
  onClose: () => void
}

/** Enter the 4-digit room PIN to take over host controls on this device. */
export function ClaimHostDialog({ claim, onClaimed, onClose }: Props) {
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
      setError(errorCode(err) === 'FORBIDDEN' ? 'Sai PIN' : 'Có lỗi kết nối, thử lại')
      setPending(false)
    }
  }

  return (
    <Dialog title="Nhận quyền Host" onClose={onClose} width="max-w-sm">
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
        <label htmlFor="host-pin" className="text-lg font-semibold">
          PIN Host (4 số)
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
          {pending ? 'Đang kiểm tra…' : 'Nhận quyền Host'}
        </button>
      </form>
    </Dialog>
  )
}
