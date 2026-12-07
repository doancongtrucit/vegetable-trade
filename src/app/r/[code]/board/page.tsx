'use client'

import { use } from 'react'
import { HostBoard } from '@/components/host/HostBoard'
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
  const { room, prevRoom, players, status, applyLocal } = useRoom(code)
  const backend = useHostBackend(code, applyLocal)
  return (
    <HostBoard
      room={room}
      prevRoom={prevRoom}
      players={players}
      status={status}
      code={code}
      backend={backend}
    />
  )
}
