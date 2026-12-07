import { isValidIncrements } from '@/game/engine'
import type { VegRecord } from '@/game/vegetables'

export interface StoredPlayer {
  playerId: string
  playerToken: string
}

function read(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // storage unavailable (private mode / quota): ignore
  }
}

function remove(key: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

export const getHostToken = (code: string): string | null => read(`vs:host:${code}`)
export const setHostToken = (code: string, token: string): void => write(`vs:host:${code}`, token)
export const clearHostToken = (code: string): void => remove(`vs:host:${code}`)

export const getPin = (code: string): string | null => read(`vs:pin:${code}`)
export const setPin = (code: string, pin: string): void => write(`vs:pin:${code}`, pin)

export function getPlayer(code: string): StoredPlayer | null {
  const raw = read(`vs:player:${code}`)
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<StoredPlayer> | null
    if (v && typeof v.playerId === 'string' && typeof v.playerToken === 'string') {
      return { playerId: v.playerId, playerToken: v.playerToken }
    }
  } catch {
    // corrupt value
  }
  return null
}
export const setPlayer = (code: string, v: StoredPlayer): void =>
  write(`vs:player:${code}`, JSON.stringify(v))
export const clearPlayer = (code: string): void => remove(`vs:player:${code}`)

/**
 * The host's round being entered (not yet confirmed), so a reload or a sleeping tablet does
 * not lose it. One per room, tagged with the round it belongs to.
 */
export interface StagedRound {
  inc: VegRecord
  /** "Lốc xoáy" switched on for this round. */
  tornado: boolean
}

export function getStagedRound(code: string, round: string): StagedRound | null {
  const raw = read(`vs:stage:${code}`)
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as { round?: unknown; inc?: unknown; tornado?: unknown } | null
    if (v && v.round === round && isValidIncrements(v.inc)) {
      return { inc: v.inc, tornado: v.tornado === true }
    }
  } catch {
    // corrupt value
  }
  return null
}
export const setStagedRound = (code: string, round: string, staged: StagedRound): void =>
  write(`vs:stage:${code}`, JSON.stringify({ round, ...staged }))
export const clearStagedRound = (code: string): void => remove(`vs:stage:${code}`)
