'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { BTN_PRIMARY } from '@/components/ui/styles'
import { createRoom } from '@/lib/api'
import { setHostToken, setPin } from '@/lib/local-tokens'

/** "Tạo bàn mới": creates a room, keeps host token + PIN on this device, shows the PIN once. */
export function CreateRoom() {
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
        {pending ? 'Đang tạo bàn…' : 'Tạo bàn mới'}
      </button>
      {error && (
        <p role="alert" className="font-bold text-crash">
          Không tạo được bàn, thử lại
        </p>
      )}
      {created && (
        <Dialog title={`Bàn ${created.code}`} onClose={openBoard} width="max-w-md">
          <p className="text-lg">
            Mã PIN Host:{' '}
            <strong className="font-display text-4xl tracking-[0.2em]">{created.pin}</strong>{' '}
            — ghi lại để nhận quyền Host trên máy khác
          </p>
          <p className="mt-2 text-base text-ink-soft">Xem lại PIN trong Cài đặt trên máy này.</p>
          <button type="button" className={`${BTN_PRIMARY} mt-5 w-full text-xl`} onClick={openBoard}>
            Mở bảng giá
          </button>
        </Dialog>
      )}
    </>
  )
}
