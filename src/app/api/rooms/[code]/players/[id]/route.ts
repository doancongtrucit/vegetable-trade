import { NextResponse } from 'next/server'
import type { VegRecord } from '@/game/vegetables'
import { GameError } from '@/server/errors'
import { readBody, requireString, withErrors } from '@/server/handle'
import { updateOwnPlayer } from '@/server/room-service'
import { getStore } from '@/server/store-instance'

export const runtime = 'nodejs'

export const PATCH = withErrors(
  async (req: Request, { params }: { params: Promise<{ code: string; id: string }> }) => {
    const { code, id } = await params
    const body = await readBody(req)
    const playerToken = requireString(body, 'playerToken')
    if (body.name !== undefined && typeof body.name !== 'string') {
      throw new GameError('BAD_REQUEST', 'invalid name')
    }
    if (
      body.counts !== undefined &&
      (typeof body.counts !== 'object' || body.counts === null || Array.isArray(body.counts))
    ) {
      throw new GameError('BAD_REQUEST', 'invalid counts')
    }
    const player = await updateOwnPlayer(getStore(), code, id, playerToken, {
      name: body.name as string | undefined,
      counts: body.counts as VegRecord | undefined,
    })
    return NextResponse.json({ player })
  },
)
