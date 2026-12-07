'use client'

import { useState, type FormEvent } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { BTN_PRIMARY, INPUT } from '@/components/ui/styles'
import { MAX_NAME, SOFT_MAX_PLAYERS } from '@/lib/host-ui'
import type { HostAction } from '@/server/room-service'
import type { PlayerRow } from '@/server/store'
import { PlayerEditor } from './PlayerEditor'

interface Props {
  players: PlayerRow[]
  pending: boolean
  run: (action: HostAction) => Promise<string | null>
  onClose: () => void
}

/** Host manages any player: add (no phone), rename, fix counts, delete. */
export function PlayersDialog({ players, pending, run, onClose }: Props) {
  const [name, setName] = useState('')
  const clean = name.trim()

  async function add(e: FormEvent) {
    e.preventDefault()
    if (pending || clean.length < 1 || clean.length > MAX_NAME) return
    if ((await run({ type: 'addPlayer', name: clean })) === null) setName('')
  }

  return (
    <Dialog title="Người chơi" onClose={onClose} width="max-w-5xl">
      {players.length > SOFT_MAX_PLAYERS && (
        <p role="note" className="mb-3 rounded-xl bg-amber-200 px-4 py-2 text-lg font-bold text-ink">
          Đã quá {SOFT_MAX_PLAYERS} người chơi
        </p>
      )}
      {players.length === 0 ? (
        <p className="mb-3 text-lg text-ink-soft">Chưa có người chơi</p>
      ) : (
        <ul className="mb-4 flex flex-col gap-2">
          {players.map((p) => (
            // Remount on remote changes so the editor shows the latest saved values.
            <PlayerEditor key={`${p.id}:${p.updated_at}`} player={p} pending={pending} run={run} />
          ))}
        </ul>
      )}
      <form onSubmit={(e) => void add(e)} className="flex gap-2">
        <input
          className={`${INPUT} min-w-0 flex-1`}
          placeholder="Tên người chơi mới"
          aria-label="Tên người chơi mới"
          value={name}
          maxLength={MAX_NAME}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className={BTN_PRIMARY} disabled={pending || clean.length < 1}>
          Thêm người chơi
        </button>
      </form>
    </Dialog>
  )
}
