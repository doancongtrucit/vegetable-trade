'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { BTN_PAPER, INPUT } from '@/components/ui/styles'
import { normalizeRoomCode } from '@/lib/room-code'

/** "Vào bàn": accepts "4821" or "RAU-4821" (any case) and opens the phone view. */
export function JoinByCode() {
  const router = useRouter()
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)

  function submit(e: FormEvent) {
    e.preventDefault()
    const code = normalizeRoomCode(value)
    if (!code) return setInvalid(true)
    router.push(`/r/${encodeURIComponent(code)}`)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor="room-code" className="text-lg font-semibold">
        Mã bàn
      </label>
      <div className="flex gap-2">
        <input
          id="room-code"
          className={`${INPUT} min-w-0 flex-1 uppercase`}
          value={value}
          placeholder="RAU-4821"
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={12}
          onChange={(e) => {
            setValue(e.target.value)
            setInvalid(false)
          }}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? 'room-code-error' : undefined}
        />
        <button type="submit" className={`${BTN_PAPER} text-lg`} disabled={!value.trim()}>
          Vào bàn
        </button>
      </div>
      {invalid && (
        <p id="room-code-error" role="alert" className="font-bold text-crash">
          Mã bàn gồm 4 chữ số, ví dụ RAU-4821
        </p>
      )}
    </form>
  )
}
