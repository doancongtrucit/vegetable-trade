import { NextResponse } from 'next/server'
import { readBody, requireString, withErrors } from '@/server/handle'
import { claimHost } from '@/server/room-service'
import { getStore } from '@/server/store-instance'

export const runtime = 'nodejs'

export const POST = withErrors(
  async (req: Request, { params }: { params: Promise<{ code: string }> }) => {
    const { code } = await params
    const body = await readBody(req)
    const { hostToken } = await claimHost(getStore(), code, requireString(body, 'pin'))
    return NextResponse.json({ hostToken })
  },
)
