'use client'

import { useReducedMotion } from 'motion/react'
import { useMemo, type ReactNode } from 'react'
import { Leaderboard } from '@/components/Leaderboard'
import type { VegId, VegRecord } from '@/game/vegetables'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'
import { useBoardSounds } from '@/lib/use-board-sounds'
import { priceSeries, referencePrices } from '@/lib/market'
import { crashedVegs } from '@/lib/price-diff'
import { orderedPlayers, roundSlots } from '@/lib/turns'
import type { RoomStatus } from '@/lib/use-room'
import type { PlayerRow, RoomRow } from '@/server/store'
import { ConnectionDot } from './ConnectionDot'
import { JoinQr } from './JoinQr'
import { PriceChart } from './PriceChart'
import { PriceTrack } from './PriceTrack'
import { RoundBadge } from './RoundBadge'
import { RoundTrack } from './RoundTrack'
import { Ticker } from './Ticker'

const T = texts({
  vi: { notFound: 'Không tìm thấy bàn', loading: 'Đang tải…', title: 'Thương Vụ Rau Củ' },
  en: { notFound: 'Table not found', loading: 'Loading…', title: 'Vegetable Stock' },
})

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
  const t = useTexts(T)
  const reduced = useReducedMotion() ?? false
  // Crashes the server recorded for a round that just advanced; undo / manual edits just slide.
  const crashed = useMemo(() => crashedVegs(prevRoom, room), [prevRoom, room])
  useBoardSounds(prevRoom, room, players)

  // Everything handed to the memoized track, ticker, chart and round strip is derived from the
  // room only (its identity changes per realtime room update), so a player saving their counts
  // re-renders the leaderboard but none of them.
  const reference = useMemo(() => (room ? referencePrices(room) : null), [room])
  const series = useMemo(() => (room ? priceSeries(room) : null), [room])
  // The round strip shows only the leaders' names: key it on the turn order's ids and names,
  // not on the players array (new on every count save). Its leader rows may hold older counts.
  const turnKey = room
    ? JSON.stringify(orderedPlayers(room, players).map((p) => [p.id, p.name]))
    : ''
  const slots = useMemo(
    () => (room ? roundSlots(room, players) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- players only matter via turnKey
    [room, turnKey],
  )

  if (status === 'not_found') return <FullScreenMessage title={t.notFound} />
  if (!room) return <FullScreenMessage title={t.loading} status={status} />

  return (
    // `fit` (tablet landscape): exactly one screen. Otherwise the page scrolls and every part
    // keeps a usable size; narrow screens put the side column under the track.
    <main className="wood-table flex min-h-dvh flex-none flex-col gap-3 p-3 sm:p-4 fit:h-dvh fit:min-h-0 fit:overflow-hidden">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
        <h1
          className={`font-display leading-none font-extrabold text-paper ${
            slots.length > 0 ? 'w-[150px] shrink-0 text-[28px]' : 'flex-1 text-[34px]'
          }`}
          style={{ textShadow: '0 3px 0 rgb(40 20 5 / 0.6)' }}
        >
          {t.title}
        </h1>
        <RoundBadge status={room.status} round={room.round} total={room.total_rounds} />
        {slots.length > 0 && (
          <div className="order-last min-w-0 basis-full wide:order-none wide:basis-0 wide:flex-[3]">
            <RoundTrack slots={slots} reduced={reduced} />
          </div>
        )}
        <div className={`flex justify-end ${slots.length > 0 ? '' : 'flex-1'}`}>
          <ConnectionDot status={status} />
        </div>
      </header>

      <Ticker prices={room.prices} reference={reference} />

      <div className="flex flex-col gap-3 wide:flex-row wide:gap-4 fit:min-h-0 fit:flex-1">
        <div className="h-[clamp(330px,calc(100dvh-320px),720px)] min-w-0 wide:flex-1 fit:h-auto fit:min-h-0">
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
        {/* Full screen and short on room: the column scrolls on its own, never over the panel. */}
        <aside className="flex w-full shrink-0 flex-col gap-3 wide:w-[240px] fit:w-[clamp(300px,28vw,460px)] fit:min-h-0 fit:overflow-y-auto">

          <div className="flex shrink-0 flex-col gap-3">
            <JoinQr code={code} compact={room.status !== 'setup'} />
            {/* Game over: the result needs the room more than the chart does. */}
            {room.status !== 'finished' && series && (
              <PriceChart series={series} totalRounds={room.total_rounds} />
            )}
          </div>
          <div className="flex min-h-[120px] flex-1 flex-col">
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
