'use client'

import { useMemo, useRef, useState } from 'react'
import type { HostBackend } from '@/components/host/backend'
import { HostBoard } from '@/components/host/HostBoard'
import { zeroRecord } from '@/game/vegetables'
import { fakeHostAction, type FakeRoomState } from './fake-host'

const CODE = 'RAU-0420'
const PIN = '1234'
const LATENCY_MS = 300

const NOW = '2026-12-07T00:00:00.000Z'
const player = (id: string, name: string) => ({
  id,
  room_id: 'dev-room',
  name,
  counts: { ...zeroRecord(), tomato: 2, carrot: 1, corn: 1 },
  updated_at: NOW,
})

const INITIAL: FakeRoomState = {
  room: {
    id: 'dev-room',
    code: CODE,
    status: 'setup',
    round: 0,
    prices: zeroRecord(),
    crash_to: 0,
    last_crashes: null,
    history: [],
    total_rounds: 6,
    turn_order: [],
    version: 1,
    updated_at: NOW,
  },
  prevRoom: null,
  players: [player('p1', 'Kiên'), player('p2', 'Minh Anh'), player('p3', 'Thảo')],
  undoStack: [],
  hostValid: true,
  seq: 10,
}

const wait = () => new Promise((r) => setTimeout(r, LATENCY_MS))

/** /dev/board?host=1 — host controls against an in-memory fake (PIN 1234). */
export function DevHostPreview() {
  const [state, setState] = useState(INITIAL)
  const [isHost, setIsHost] = useState(true)
  // Source of truth for async callbacks: actions validate against the newest room, like a server.
  const latest = useRef(INITIAL)

  const backend = useMemo<HostBackend>(() => {
    const commit = (next: FakeRoomState) => {
      latest.current = next
      setState(next)
    }
    return {
      isHost,
      send: async (action) => {
        await wait()
        commit(fakeHostAction(latest.current, action))
      },
      claim: async (pin) => {
        await wait()
        if (pin !== PIN) throw new Error('FORBIDDEN')
        commit({ ...latest.current, hostValid: true })
        setIsHost(true)
      },
      dropHost: () => setIsHost(false),
      getPin: () => PIN,
      join: async (name) => {
        await wait()
        const cur = latest.current // players join without host rights
        const next = fakeHostAction({ ...cur, hostValid: true }, { type: 'addPlayer', name })
        commit({ ...next, hostValid: cur.hostValid })
        return next.players[next.players.length - 1]
      },
    }
  }, [isHost])

  const loseHost = () => {
    latest.current = { ...latest.current, hostValid: false }
    setState(latest.current)
  }

  return (
    <>
      <HostBoard
        room={state.room}
        prevRoom={state.prevRoom}
        players={state.players}
        status="live"
        code={CODE}
        backend={backend}
      />
      <button
        type="button"
        data-dev-controls
        className="fixed top-1 right-12 z-40 rounded bg-black/70 px-2 py-0.5 text-xs text-white"
        onClick={loseHost}
        title="Simulate another device claiming host with the PIN"
      >
        dev: host claimed elsewhere
      </button>
    </>
  )
}
