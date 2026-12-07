'use client'

import { useMemo, useReducer, useState } from 'react'
import { BoardView, type BoardViewProps } from '@/components/board/BoardView'
import { applyIncrements } from '@/game/engine'
import { VEG_IDS, zeroRecord, type VegId } from '@/game/vegetables'
import { moveVegAction } from '@/lib/host-ui'
import { hasIncrements, padReducer } from '@/lib/increment-pad'
import type { HostBackend } from './backend'
import { HostPanel } from './HostPanel'
import { useHostRunner } from './use-host-runner'

interface Props extends Omit<BoardViewProps, 'children' | 'onMoveVeg' | 'staged'> {
  backend: HostBackend
}

/**
 * The price board with host controls. The round being entered lives here, shared by the
 * pad under the board and drag & drop on the track: both only stage it until "Xác nhận vòng".
 */
export function HostBoard({ backend, ...board }: Props) {
  const runner = useHostRunner(backend)
  const { room } = board
  const [inc, dispatch] = useReducer(padReducer, undefined, zeroRecord)

  // A new round (confirmed, undone, new game) starts with nothing staged.
  const roundKey = room ? `${room.id}:${room.status}:${room.round}` : ''
  const [seenRound, setSeenRound] = useState(roundKey)
  if (seenRound !== roundKey) {
    setSeenRound(roundKey)
    dispatch({ type: 'reset' })
  }

  const playing = room?.status === 'playing'
  const prices = room?.prices
  const crashTo = room?.crash_to
  const staged = useMemo(() => {
    if (!playing || !prices || crashTo === undefined || !hasIncrements(inc)) return null
    return {
      prices: applyIncrements(prices, inc, crashTo).prices,
      ids: VEG_IDS.filter((id) => inc[id] > 0),
    }
  }, [playing, prices, crashTo, inc])

  const onMoveVeg =
    backend.isHost && room
      ? async (id: VegId, level: number) => {
          const move = moveVegAction(room, id, level)
          if (!move) return null
          if (move.kind === 'stage') {
            dispatch({ type: 'set', id, value: move.steps })
            return null
          }
          if (move.kind === 'unreachable') {
            runner.showToast(`Rau sập về ${room.crash_to}, không xuống được giá ${level}`)
            return 'UNREACHABLE'
          }
          return runner.run(move.action)
        }
      : undefined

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
        />
      )}
    </BoardView>
  )
}
