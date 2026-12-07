'use client'

import { useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { Leaderboard } from '@/components/Leaderboard'
import { crashedVegs } from '@/lib/price-diff'
import type { RoomStatus } from '@/lib/use-room'
import type { PlayerRow, RoomRow } from '@/server/store'
import { ConnectionDot } from './ConnectionDot'
import { JoinQr } from './JoinQr'
import { PriceTrack } from './PriceTrack'
import { RoundBadge } from './RoundBadge'

export interface BoardViewProps {
  room: RoomRow | null
  prevRoom: RoomRow | null
  players: PlayerRow[]
  status: RoomStatus
  code: string
  /** Slot under the track (Task 8 puts host controls here). */
  children?: ReactNode
}

function FullScreenMessage({ title, status }: { title: string; status?: RoomStatus }) {
  return (
    <main className="wood-table flex min-h-dvh flex-1 flex-col items-center justify-center gap-4 p-6">
      <div className="paper-card font-display px-10 pt-6 pb-4 text-center text-5xl font-extrabold text-ink">
        {title}
      </div>
      {status === 'reconnecting' && <ConnectionDot status={status} />}
    </main>
  )
}

/** The shared tablet price board (landscape). Presentational: all data comes in via props. */
export function BoardView({ room, prevRoom, players, status, code, children }: BoardViewProps) {
  const reduced = useReducedMotion() ?? false

  if (status === 'not_found') return <FullScreenMessage title="Không tìm thấy bàn" />
  if (!room) return <FullScreenMessage title="Đang tải…" status={status} />

  // Crashes the server recorded for a round that just advanced; undo / manual edits just slide.
  const crashed = crashedVegs(prevRoom, room)

  return (
    <main className="wood-table flex h-dvh min-h-0 flex-1 flex-col gap-3 overflow-hidden p-4">
      <header className="flex shrink-0 items-center gap-4">
        <h1
          className="font-display flex-1 text-[34px] leading-none font-extrabold text-paper"
          style={{ textShadow: '0 3px 0 rgb(40 20 5 / 0.6)' }}
        >
          Thương Vụ Rau Củ
        </h1>
        <RoundBadge status={room.status} round={room.round} />
        <div className="flex flex-1 justify-end">
          <ConnectionDot status={status} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-4">
        <div className="min-h-0 min-w-0 flex-1">
          <PriceTrack
            prices={room.prices}
            crashed={crashed}
            crashKey={room.version}
            reduced={reduced}
          />
        </div>
        <aside className="flex w-[300px] shrink-0 flex-col gap-3">
          <JoinQr code={code} />
          <div className="flex min-h-0 flex-1 flex-col">
            <Leaderboard
              players={players}
              prices={room.prices}
              finished={room.status === 'finished'}
              expandable
            />
          </div>
        </aside>
      </div>

      {children && <div className="shrink-0">{children}</div>}
    </main>
  )
}
