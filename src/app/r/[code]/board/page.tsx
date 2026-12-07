'use client'

import { use } from 'react'
import { BoardView } from '@/components/board/BoardView'
import { HostPanel } from '@/components/host/HostPanel'
import { useHostBackend } from '@/lib/use-host-backend'
import { useRoom } from '@/lib/use-room'

function decodeCode(raw: string): string {
  try {
    return decodeURIComponent(raw).toUpperCase()
  } catch {
    return raw.toUpperCase() // malformed %-escape
  }
}

export default function BoardPage({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeCode(use(params).code)
  const { room, prevRoom, players, status } = useRoom(code)
  const backend = useHostBackend(code)
  return (
    <BoardView room={room} prevRoom={prevRoom} players={players} status={status} code={code}>
      {room && <HostPanel code={code} room={room} players={players} backend={backend} />}
    </BoardView>
  )
}
