'use client'

import { sfx } from '@/lib/sfx'
import { useEffect, useMemo, useReducer, useState } from 'react'
import { BoardView, type BoardViewProps } from '@/components/board/BoardView'
import { applyIncrements } from '@/game/engine'
import { VEG_IDS, zeroRecord, type VegId } from '@/game/vegetables'
import { moveVegAction } from '@/lib/host-ui'
import { hasIncrements, padReducer } from '@/lib/increment-pad'
import { clearStagedRound, getStagedRound, setStagedRound } from '@/lib/local-tokens'
import { useWakeLock } from '@/lib/use-wake-lock'
import type { HostBackend } from './backend'
import { HostPanel } from './HostPanel'
import { useHostRunner } from './use-host-runner'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    tornadoNoCrash: (level: number) => `Vòng có lốc xoáy không sập giá, không xuống được giá ${level}`,
    cantReach: (crashTo: number, level: number) =>
      `Rau sập về ${crashTo}, không xuống được giá ${level}`,
  },
  en: {
    tornadoNoCrash: (level: number) => `Tornado round: no crash, can't go down to price ${level}`,
    cantReach: (crashTo: number, level: number) =>
      `Veg crashes to ${crashTo}, can't go down to price ${level}`,
  },
})

interface Props extends Omit<BoardViewProps, 'children' | 'onMoveVeg' | 'staged'> {
  backend: HostBackend
}

/**
 * The price board with host controls. The round being entered lives here, shared by the
 * pad under the board and drag & drop on the track: both only stage it until "Xác nhận vòng".
 */
export function HostBoard({ backend, ...board }: Props) {
  const t = useTexts(T)
  const runner = useHostRunner(backend)
  const { room, code } = board
  // The board sits in the middle of the table for the whole game: keep the screen on.
  useWakeLock(Boolean(room))
  const [inc, dispatch] = useReducer(padReducer, undefined, zeroRecord)
  // "Lốc xoáy" played this round: nothing crashes (sent with "Xác nhận vòng").
  const [tornado, setTornado] = useState(false)

  // A new round (confirmed, undone, new game) starts with what this device saved for it, if
  // anything (a reload or a sleeping tablet keeps the round being entered), else nothing.
  const roundKey = room ? `${room.id}:${room.status}:${room.round}` : ''
  const [seenRound, setSeenRound] = useState('')
  if (seenRound !== roundKey) {
    setSeenRound(roundKey)
    const saved = room?.status === 'playing' ? getStagedRound(code, roundKey) : null
    if (saved) VEG_IDS.forEach((id) => dispatch({ type: 'set', id, value: saved.inc[id] }))
    else dispatch({ type: 'reset' })
    setTornado(saved?.tornado ?? false)
  }

  useEffect(() => {
    if (!roundKey || seenRound !== roundKey) return
    if (hasIncrements(inc) || tornado) setStagedRound(code, roundKey, { inc, tornado })
    else clearStagedRound(code)
  }, [code, roundKey, seenRound, inc, tornado])

  const playing = room?.status === 'playing'
  const prices = room?.prices
  const crashTo = room?.crash_to
  const market = room?.market_mode ?? false
  const staged = useMemo(() => {
    if (!playing || !prices || crashTo === undefined || !hasIncrements(inc)) return null
    return {
      prices: applyIncrements(prices, inc, crashTo, { market, tornado }).prices,
      ids: VEG_IDS.filter((id) => inc[id] > 0),
    }
  }, [playing, prices, crashTo, market, tornado, inc])

  // Stable across player count saves (the track is memoized): only room / tornado / host change it.
  const { run, showToast } = runner
  const isHost = backend.isHost
  const onMoveVeg = useMemo(
    () =>
      isHost && room
        ? async (id: VegId, level: number) => {
            const move = moveVegAction(room, id, level, tornado)
            if (!move) return null
            if (move.kind === 'stage') {
              dispatch({ type: 'set', id, value: move.steps })
              return null
            }
            if (move.kind === 'unreachable') {
              showToast(
                tornado
                  ? t.tornadoNoCrash(level)
                  : t.cantReach(room.crash_to, level),
              )
              return 'UNREACHABLE'
            }
            return run(move.action)
          }
        : undefined,
    [isHost, room, tornado, showToast, run, t],
  )

  return (
    <BoardView {...board} onMoveVeg={onMoveVeg} moveDisabled={runner.pending} staged={staged}>
      {room && (
        <HostPanel
          room={room}
          players={board.players}
          backend={backend}
          runner={runner}
          increments={inc}
          dispatchIncrements={dispatch}
          tornado={tornado}
          onTornado={(on) => {
            if (on) sfx.tornado()
            setTornado(on)
          }}
        />
      )}
    </BoardView>
  )
}
