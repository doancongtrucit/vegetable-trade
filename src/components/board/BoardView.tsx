'use client'

import { useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { Leaderboard } from '@/components/Leaderboard'
import type { VegId, VegRecord } from '@/game/vegetables'
import { useCrashAlert } from '@/lib/crash-alert'
import { priceSeries, referencePrices } from '@/lib/market'
import { crashedVegs } from '@/lib/price-diff'
import { roundSlots } from '@/lib/turns'
import type { RoomStatus } from '@/lib/use-room'
import type { PlayerRow, RoomRow } from '@/server/store'
import { ConnectionDot } from './ConnectionDot'
import { JoinQr } from './JoinQr'
import { PriceChart } from './PriceChart'
import { PriceTrack } from './PriceTrack'
import { RoundBadge } from './RoundBadge'
import { RoundTrack } from './RoundTrack'
import { Ticker } from './Ticker'

export interface BoardViewProps {
  room: RoomRow | null
  prevRoom: RoomRow | null
  players: PlayerRow[]
  status: RoomStatus
  code: string
  /** Slot under the track (Task 8 puts host controls here). */
  children?: ReactNode
  /** Host only: drag a vegetable to another price row. Resolves to null on success. */
  onMoveVeg?: (id: VegId, level: number) => Promise<string | null>
  moveDisabled?: boolean
  /** Host only: the round being entered (prices it would give, and which vegetables moved). */
  staged?: { prices: VegRecord; ids: VegId[] } | null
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
export function BoardView({
  room,
  prevRoom,
  players,
  status,
  code,
  children,
  onMoveVeg,
  moveDisabled,
  staged,
}: BoardViewProps) {
  const reduced = useReducedMotion() ?? false
  // Crashes the server recorded for a round that just advanced; undo / manual edits just slide.
  const crashed = crashedVegs(prevRoom, room)
  useCrashAlert(room?.version ?? null, crashed.length > 0, 'sound')

  if (status === 'not_found') return <FullScreenMessage title="Không tìm thấy bàn" />
  if (!room) return <FullScreenMessage title="Đang tải…" status={status} />

  const reference = referencePrices(room)
  const slots = roundSlots(room, players)

  return (
    <main className="wood-table flex h-dvh min-h-0 flex-none flex-col gap-3 overflow-hidden p-4">
      <header className="flex shrink-0 items-center gap-4">
        <h1
          className={`font-display leading-none font-extrabold text-paper ${
            slots.length > 0 ? 'w-[150px] shrink-0 text-[28px]' : 'flex-1 text-[34px]'
          }`}
          style={{ textShadow: '0 3px 0 rgb(40 20 5 / 0.6)' }}
        >
          Thương Vụ Rau Củ
        </h1>
        <RoundBadge status={room.status} round={room.round} total={room.total_rounds} />
        {slots.length > 0 && (
          <div className="min-w-0 flex-[3]">
            <RoundTrack slots={slots} reduced={reduced} />
          </div>
        )}
        <div className={`flex justify-end ${slots.length > 0 ? '' : 'flex-1'}`}>
          <ConnectionDot status={status} />
        </div>
      </header>

      <Ticker prices={room.prices} reference={reference} />

      <div className="flex min-h-0 flex-1 gap-4">
        <div className="min-h-0 min-w-0 flex-1">
          <PriceTrack
            prices={staged?.prices ?? room.prices}
            market={room.status !== 'setup' && room.market_mode}
            staged={staged?.ids}
            crashed={crashed}
            crashKey={room.version}
            reduced={reduced}
            reference={reference}
            onMoveVeg={onMoveVeg}
            moveDisabled={moveDisabled}
          />
        </div>
        <aside className="flex min-h-0 w-[300px] shrink-0 flex-col gap-3">
          <div className="flex shrink-0 flex-col gap-3">
            <JoinQr code={code} compact={room.status !== 'setup'} />
            {/* Game over: the result needs the room more than the chart does. */}
            {room.status !== 'finished' && (
              <PriceChart series={priceSeries(room)} totalRounds={room.total_rounds} />
            )}
          </div>
          <div className="flex min-h-0 flex-1 flex-col">
            <Leaderboard
              players={players}
              prices={room.prices}
              finished={room.status === 'finished'}
              expandable
              dense
            />
          </div>
        </aside>
      </div>

      {children && <div className="shrink-0">{children}</div>}
    </main>
  )
}
