'use client'

import { useState } from 'react'
import { BoardView } from '@/components/board/BoardView'
import { applyIncrements, MAX_PRICE } from '@/game/engine'
import { pushRound, replaceLast } from '@/game/history'
import { VEG_IDS, type VegRecord, zeroRecord } from '@/game/vegetables'
import type { RoomStatus } from '@/lib/use-room'
import type { PlayerRow, RoomRow } from '@/server/store'

const CODE = 'RAU-0420'

const FAKE_ROOM: RoomRow = {
  id: 'dev-room',
  code: CODE,
  status: 'playing',
  round: 2,
  prices: { tomato: 4, carrot: 1, cabbage: 3, corn: 0, eggplant: 2 },
  crash_to: 0,
  last_crashes: null,
  history: [
    { tomato: 2, carrot: 0, cabbage: 1, corn: 4, eggplant: 3 },
    { tomato: 3, carrot: 0, cabbage: 2, corn: 5, eggplant: 3 },
    { tomato: 4, carrot: 1, cabbage: 3, corn: 0, eggplant: 2 },
  ],
  total_rounds: 4,
  turn_order: ['p2', 'p1', 'p3', 'p4'],
  market_mode: false,
  version: 1,
  updated_at: '2026-12-07T00:00:00.000Z',
}

const player = (id: string, name: string, counts: VegRecord): PlayerRow => ({
  id,
  room_id: FAKE_ROOM.id,
  name,
  counts,
  updated_at: FAKE_ROOM.updated_at,
})

const FAKE_PLAYERS: PlayerRow[] = [
  player('p1', 'Kiên', { tomato: 3, carrot: 1, cabbage: 0, corn: 2, eggplant: 1 }),
  player('p2', 'Minh Anh', { tomato: 0, carrot: 4, cabbage: 2, corn: 1, eggplant: 0 }),
  player('p3', 'Hoàng Long', { tomato: 1, carrot: 0, cabbage: 3, corn: 0, eggplant: 3 }),
  player('p4', 'Thảo', { tomato: 2, carrot: 2, cabbage: 1, corn: 1, eggplant: 1 }),
]

/** Keep the fake price history in step like the server does. */
function withHistory(prev: RoomRow, room: RoomRow) {
  if (room.prices === prev.prices) return room.history
  return room.round > prev.round
    ? pushRound(prev.history, prev.prices, room.prices)
    : replaceLast(prev.history, room.prices)
}

interface State {
  room: RoomRow
  prevRoom: RoomRow | null
}

function next(s: State, patch: Partial<RoomRow>): State {
  // like the server: only a confirmed round records crashes
  const room = { ...s.room, last_crashes: null, ...patch, version: s.room.version + 1 }
  room.history = withHistory(s.room, room)
  return { prevRoom: s.room, room }
}

export function DevBoardPreview() {
  const [state, setState] = useState<State>({ room: FAKE_ROOM, prevRoom: null })
  const [status, setStatus] = useState<RoomStatus>('live')

  const simulateRound = () =>
    setState((s) => {
      const inc = zeroRecord()
      for (const id of VEG_IDS) inc[id] = Math.floor(Math.random() * 3)
      const { prices, crashes } = applyIncrements(s.room.prices, inc, s.room.crash_to)
      const round = Math.min(s.room.round + 1, FAKE_ROOM.total_rounds)
      const status = round >= FAKE_ROOM.total_rounds ? 'finished' : 'playing'
      return next(s, { prices, round, status, last_crashes: crashes })
    })

  const crashTomato = () =>
    setState((s) => {
      const inc = zeroRecord()
      inc.tomato = MAX_PRICE - s.room.prices.tomato + 1 // exactly one step past MAX_PRICE
      const { prices, crashes } = applyIncrements(s.room.prices, inc, s.room.crash_to)
      return next(s, { prices, round: s.room.round + 1, status: 'playing', last_crashes: crashes })
    })

  const undoLikeDrop = () =>
    setState((s) => {
      const id = VEG_IDS.find((v) => s.room.prices[v] > 0) ?? 'tomato'
      return next(s, { prices: { ...s.room.prices, [id]: Math.max(0, s.room.prices[id] - 2) } })
    })

  const finish = () => setState((s) => next(s, { status: 'finished', round: FAKE_ROOM.total_rounds }))
  const reset = () => setState({ room: FAKE_ROOM, prevRoom: null })

  const btn = 'rounded-lg bg-black/60 px-3 py-1.5 text-sm font-semibold text-white hover:bg-black/80'
  return (
    <BoardView {...state} players={FAKE_PLAYERS} status={status} code={CODE}>
      <div className="flex flex-wrap items-center gap-2" data-dev-controls>
        <span className="text-xs font-bold text-white/70 uppercase">dev</span>
        <button type="button" className={btn} onClick={simulateRound}>Simulate round</button>
        <button type="button" className={btn} onClick={crashTomato}>Crash tomato</button>
        <button type="button" className={btn} onClick={undoLikeDrop}>Undo-like drop</button>
        <button type="button" className={btn} onClick={finish}>Finish</button>
        <button type="button" className={btn} onClick={reset}>Reset</button>
        <button
          type="button"
          className={btn}
          onClick={() => setStatus((v) => (v === 'live' ? 'reconnecting' : 'live'))}
        >
          Toggle reconnecting
        </button>
      </div>
    </BoardView>
  )
}
