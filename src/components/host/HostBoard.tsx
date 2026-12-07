'use client'

import { BoardView, type BoardViewProps } from '@/components/board/BoardView'
import type { VegId } from '@/game/vegetables'
import { moveVegAction } from '@/lib/host-ui'
import type { HostBackend } from './backend'
import { HostPanel } from './HostPanel'
import { useHostRunner } from './use-host-runner'

interface Props extends Omit<BoardViewProps, 'children' | 'onMoveVeg'> {
  backend: HostBackend
}

/** The price board with host controls; the host can also drag vegetables along the track. */
export function HostBoard({ backend, ...board }: Props) {
  const runner = useHostRunner(backend)
  const { room } = board

  const onMoveVeg =
    backend.isHost && room
      ? async (id: VegId, level: number) => {
          const action = moveVegAction(room, id, level)
          return action ? runner.run(action) : null
        }
      : undefined

  return (
    <BoardView {...board} onMoveVeg={onMoveVeg} moveDisabled={runner.pending}>
      {room && (
        <HostPanel
          code={board.code}
          room={room}
          players={board.players}
          backend={backend}
          runner={runner}
        />
      )}
    </BoardView>
  )
}
