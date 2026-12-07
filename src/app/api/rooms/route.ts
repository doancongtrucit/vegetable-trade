import { NextResponse } from 'next/server'
import { withErrors } from '@/server/handle'
import { createRoom } from '@/server/room-service'
import { getStore } from '@/server/store-instance'

export const runtime = 'nodejs'

export const POST = withErrors(async () => {
  const { room, hostToken, pin } = await createRoom(getStore())
  return NextResponse.json({ room, hostToken, pin, code: room.code })
})
