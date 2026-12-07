import { NextResponse } from 'next/server'
import { readBody, requireString, withErrors } from '@/server/handle'
import { joinAsPlayer } from '@/server/room-service'
import { getStore } from '@/server/store-instance'

export const runtime = 'nodejs'

export const POST = withErrors(
  async (req: Request, { params }: { params: Promise<{ code: string }> }) => {
    const { code } = await params
    const body = await readBody(req)
    const { player, playerToken } = await joinAsPlayer(getStore(), code, requireString(body, 'name'))
    return NextResponse.json({ player, playerToken })
  },
)
