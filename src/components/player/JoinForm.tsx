'use client'

import { useState, type FormEvent } from 'react'
import { BTN_PRIMARY, INPUT } from '@/components/ui/styles'
import { joinRoom } from '@/lib/api'
import { errorCode } from '@/lib/host-ui'
import { setPlayer } from '@/lib/local-tokens'
import type { PlayerRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    name: 'Tên của bạn',
    joining: 'Đang vào bàn…',
    join: 'Vào bàn',
    notFound: 'Không tìm thấy bàn',
    failed: 'Có lỗi kết nối, thử lại',
  },
  en: {
    name: 'Your name',
    joining: 'Joining…',
    join: 'Join',
    notFound: 'Table not found',
    failed: 'Connection error, try again',
  },
})

const MAX_NAME = 20

interface Props {
  code: string
  onJoined: (player: PlayerRow) => void
  /** Override the network call (dev preview). Default: joinRoom + remember the player token. */
  join?: (name: string) => Promise<PlayerRow>
}

async function defaultJoin(code: string, name: string): Promise<PlayerRow> {
  const { player, playerToken } = await joinRoom(code, name)
  setPlayer(code, { playerId: player.id, playerToken })
  return player
}

/** Name entry for a new player (phone, or the tablet's "Tôi cũng chơi"). */
export function JoinForm({ code, onJoined, join }: Props) {
  const t = useTexts(T)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const clean = name.trim()
  const valid = clean.length >= 1 && clean.length <= MAX_NAME

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (pending || !valid) return
    setPending(true)
    setError(null)
    try {
      onJoined(await (join ? join(clean) : defaultJoin(code, clean)))
    } catch (err) {
      setError(errorCode(err) === 'NOT_FOUND' ? t.notFound : t.failed)
      setPending(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
      <label htmlFor="join-name" className="text-lg font-semibold">
        {t.name}
      </label>
      <input
        id="join-name"
        className={INPUT}
        value={name}
        maxLength={MAX_NAME}
        autoComplete="nickname"
        onChange={(e) => setName(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'join-error' : undefined}
        autoFocus
      />
      {error && (
        <p id="join-error" role="alert" className="font-bold text-crash">
          {error}
        </p>
      )}
      <button type="submit" className={BTN_PRIMARY} disabled={pending || !valid}>
        {pending ? t.joining : t.join}
      </button>
    </form>
  )
}
