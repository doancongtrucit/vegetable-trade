'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { BTN_PRIMARY } from '@/components/ui/styles'
import { createRoom } from '@/lib/api'
import { setHostToken, setPin } from '@/lib/local-tokens'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    create: 'Tạo bàn mới',
    creating: 'Đang tạo bàn…',
    failed: 'Không tạo được bàn, thử lại',
    table: (code: string) => `Bàn ${code}`,
    pin: 'Mã PIN Host:',
    pinHint: '— ghi lại để nhận quyền Host trên máy khác',
    pinLater: 'Xem lại PIN trong Cài đặt trên máy này.',
    open: 'Mở bảng giá',
  },
  en: {
    create: 'Create a table',
    creating: 'Creating…',
    failed: 'Could not create the table, try again',
    table: (code: string) => `Table ${code}`,
    pin: 'Host PIN:',
    pinHint: '— note it down to take over as host on another device',
    pinLater: 'You can see the PIN again in Settings on this device.',
    open: 'Open the price board',
  },
})

/** "Tạo bàn mới": creates a room, keeps host token + PIN on this device, shows the PIN once. */
export function CreateRoom() {
  const t = useTexts(T)
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const [created, setCreated] = useState<{ code: string; pin: string } | null>(null)

  async function create() {
    if (pending) return
    setPending(true)
    setError(false)
    try {
      const { code, hostToken, pin } = await createRoom()
      setHostToken(code, hostToken)
      setPin(code, pin)
      setCreated({ code, pin })
    } catch {
      setError(true)
      setPending(false)
    }
  }

  const openBoard = () => {
    if (created) router.push(`/r/${encodeURIComponent(created.code)}/board`)
  }

  return (
    <>
      <button
        type="button"
        className={`${BTN_PRIMARY} min-h-16 w-full text-2xl`}
        disabled={pending}
        onClick={() => void create()}
      >
        {pending ? t.creating : t.create}
      </button>
      {error && (
        <p role="alert" className="font-bold text-crash">
          {t.failed}
        </p>
      )}
      {created && (
        <Dialog title={t.table(created.code)} onClose={openBoard} width="max-w-md">
          <p className="text-lg">
            {t.pin}{' '}
            <strong className="font-display text-4xl tracking-[0.2em]">{created.pin}</strong>{' '}
            {t.pinHint}
          </p>
          <p className="mt-2 text-base text-ink-soft">{t.pinLater}</p>
          <button type="button" className={`${BTN_PRIMARY} mt-5 w-full text-xl`} onClick={openBoard}>
            {t.open}
          </button>
        </Dialog>
      )}
    </>
  )
}
