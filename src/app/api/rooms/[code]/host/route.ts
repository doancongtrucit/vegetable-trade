import { NextResponse } from 'next/server'
import { GameError } from '@/server/errors'
import { readBody, requireString, withErrors } from '@/server/handle'
import { hostAction, type HostAction } from '@/server/room-service'
import { getStore } from '@/server/store-instance'

export const runtime = 'nodejs'

export const POST = withErrors(
  async (req: Request, { params }: { params: Promise<{ code: string }> }) => {
    const { code } = await params
    const body = await readBody(req)
    const hostToken = requireString(body, 'hostToken')
    const action = body.action as { type?: unknown } | null
    if (typeof action !== 'object' || action === null || typeof action.type !== 'string') {
      throw new GameError('BAD_REQUEST', 'invalid action')
    }
    const room = await hostAction(getStore(), code, hostToken, action as HostAction)
    return NextResponse.json({ room })
  },
)
