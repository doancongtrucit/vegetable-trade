'use client'

import { use } from 'react'
import { BoardView } from '@/components/board/BoardView'
import { useRoom } from '@/lib/use-room'

export default function BoardPage({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent(use(params).code).toUpperCase()
  const { room, prevRoom, players, status } = useRoom(code)
  return (
    <BoardView room={room} prevRoom={prevRoom} players={players} status={status} code={code} />
  )
}
