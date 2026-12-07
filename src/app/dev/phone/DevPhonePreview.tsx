'use client'

import { useState } from 'react'
import { JoinForm } from '@/components/player/JoinForm'
import { PhoneView } from '@/components/player/PhoneView'
import { applyIncrements, MAX_PRICE } from '@/game/engine'
import { pushRound, replaceLast } from '@/game/history'
import { VEG_IDS, type VegRecord, zeroRecord } from '@/game/vegetables'
import type { PlayerRow, RoomRow } from '@/server/store'

const CODE = 'RAU-0420'
const UPDATED = '2026-12-07T00:00:00.000Z'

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
  updated_at: UPDATED,
}

const player = (id: string, name: string, counts: VegRecord): PlayerRow => ({
  id,
  room_id: FAKE_ROOM.id,
  name,
  counts,
  updated_at: UPDATED,
})

const ME = player('p1', 'Kiên', { tomato: 3, carrot: 1, cabbage: 0, corn: 2, eggplant: 1 })
const OTHERS: PlayerRow[] = [
  player('p2', 'Minh Anh', { tomato: 0, carrot: 4, cabbage: 2, corn: 1, eggplant: 0 }),
  player('p3', 'Hoàng Long', { tomato: 1, carrot: 0, cabbage: 3, corn: 0, eggplant: 3 }),
  player('p4', 'Thảo', { tomato: 2, carrot: 2, cabbage: 1, corn: 1, eggplant: 1 }),
]

interface State {
  room: RoomRow
  prevRoom: RoomRow | null
}

function next(s: State, patch: Partial<RoomRow>): State {
  // like the server: only a confirmed round records crashes
  const room = { ...s.room, last_crashes: null, ...patch, version: s.room.version + 1 }
  if (room.prices !== s.room.prices) {
    room.history =
      room.round > s.room.round
        ? pushRound(s.room.history, s.room.prices, room.prices)
        : replaceLast(s.room.history, room.prices)
  }
  return { prevRoom: s.room, room }
}

/** Phone view on fake data: counts edit locally, buttons simulate host actions. */
export function DevPhonePreview() {
  const [state, setState] = useState<State>({ room: FAKE_ROOM, prevRoom: null })
  const [counts, setCounts] = useState<VegRecord>(ME.counts)
  const [joined, setJoined] = useState(true)

  const round = () =>
    setState((s) => {
      const inc = zeroRecord()
      for (const id of VEG_IDS) inc[id] = Math.floor(Math.random() * 3)
      const { prices, crashes } = applyIncrements(s.room.prices, inc, s.room.crash_to)
      const r = Math.min(s.room.round + 1, FAKE_ROOM.total_rounds)
      const status = r >= FAKE_ROOM.total_rounds ? 'finished' : 'playing'
      return next(s, { prices, round: r, status, last_crashes: crashes })
    })
  const crash = () =>
    setState((s) => {
      const inc = zeroRecord()
      inc.tomato = MAX_PRICE - s.room.prices.tomato + 1
      const { prices, crashes } = applyIncrements(s.room.prices, inc, s.room.crash_to)
      return next(s, { prices, round: s.room.round + 1, status: 'playing', last_crashes: crashes })
    })
  const finish = () => setState((s) => next(s, { status: 'finished', round: FAKE_ROOM.total_rounds }))
  const reset = () => {
    setState({ room: FAKE_ROOM, prevRoom: null })
    setCounts(ME.counts)
  }

  const btn = 'rounded-lg bg-black/70 px-2.5 py-1 text-xs font-semibold text-white'
  return (
    <div className="flex flex-1 flex-col">
      <PhoneView
        code={CODE}
        {...state}
        players={OTHERS}
        status="live"
        me={joined ? { row: { ...ME, counts }, onCountsChange: setCounts } : null}
        join={
          <JoinForm
            code={CODE}
            join={async (name) => ({ ...ME, name })}
            onJoined={() => setJoined(true)}
          />
        }
      />
      <div className="flex flex-wrap gap-1.5 bg-black/80 p-2" data-dev-controls>
        <button type="button" className={btn} onClick={round}>Round</button>
        <button type="button" className={btn} onClick={crash}>Crash tomato</button>
        <button type="button" className={btn} onClick={finish}>Finish</button>
        <button type="button" className={btn} onClick={() => setJoined((j) => !j)}>Toggle join</button>
        <button type="button" className={btn} onClick={reset}>Reset</button>
      </div>
    </div>
  )
}
