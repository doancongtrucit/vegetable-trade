import { NextResponse } from 'next/server'
import { GameError, httpStatus } from './errors'

export function withErrors<A extends unknown[]>(
  fn: (...args: A) => Promise<Response>,
): (...args: A) => Promise<Response> {
  return async (...args: A) => {
    try {
      return await fn(...args)
    } catch (e) {
      if (e instanceof GameError) {
        return NextResponse.json({ error: e.code }, { status: httpStatus(e.code) })
      }
      console.error('unhandled error in route handler', e instanceof Error ? e.message : e)
      return NextResponse.json({ error: 'INTERNAL' }, { status: 500 })
    }
  }
}

/** Parses the JSON body as an object, or throws BAD_REQUEST. */
export async function readBody(req: Request): Promise<Record<string, unknown>> {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    throw new GameError('BAD_REQUEST', 'invalid json')
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new GameError('BAD_REQUEST', 'body must be an object')
  }
  return body as Record<string, unknown>
}

export function requireString(body: Record<string, unknown>, key: string): string {
  const v = body[key]
  if (typeof v !== 'string' || v.length === 0) throw new GameError('BAD_REQUEST', `missing ${key}`)
  return v
}
