import type { HostAction } from '@/server/room-service'
import type { PlayerRow, RoomRow } from '@/server/store'
import type { VegRecord } from '@/game/vegetables'
import { getHostToken, getPlayer } from './local-tokens'

async function call<T>(
  url: string,
  method: 'POST' | 'PATCH',
  body: unknown,
  init?: { keepalive?: boolean },
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  })
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `HTTP_${res.status}`)
  }
  return data as T
}

const base = (code: string) => `/api/rooms/${encodeURIComponent(code)}`

export const createRoom = () =>
  call<{ room: RoomRow; hostToken: string; pin: string; code: string }>('/api/rooms', 'POST', {})

export const claimHost = (code: string, pin: string) =>
  call<{ hostToken: string }>(`${base(code)}/host/claim`, 'POST', { pin })

export function hostAction(code: string, action: HostAction) {
  const hostToken = getHostToken(code)
  if (!hostToken) return Promise.reject(new Error('FORBIDDEN'))
  return call<{ room: RoomRow }>(`${base(code)}/host`, 'POST', { hostToken, action })
}

export const joinRoom = (code: string, name: string) =>
  call<{ player: PlayerRow; playerToken: string }>(`${base(code)}/players`, 'POST', { name })

export function updateMe(code: string, patch: { name?: string; counts?: VegRecord }) {
  const me = getPlayer(code)
  if (!me) return Promise.reject(new Error('FORBIDDEN'))
  return call<{ player: PlayerRow }>(
    `${base(code)}/players/${encodeURIComponent(me.playerId)}`,
    'PATCH',
    { playerToken: me.playerToken, ...patch },
    // tiny body: lets a save flushed on pagehide outlive the page
    { keepalive: true },
  )
}
