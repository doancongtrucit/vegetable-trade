import { MAX_PRICE, MIN_PRICE } from '@/game/engine'
import type { VegId, VegRecord } from '@/game/vegetables'
import type { RoomRow } from '@/server/store'

/** Stock-board colours (Vietnamese exchange convention). */
export type Tone = 'up' | 'down' | 'flat' | 'ceiling' | 'floor'

export const TONE_COLOR: Record<Tone, string> = {
  up: '#16a34a', // tăng: xanh lá
  down: '#dc2626', // giảm: đỏ
  flat: '#d97706', // đứng giá: vàng
  ceiling: '#a21caf', // trần: tím
  floor: '#0891b2', // sàn: xanh lam
}

/** Brighter variants for text on the dark ticker / chart panels. */
export const TONE_COLOR_DARK: Record<Tone, string> = {
  up: '#4ade80',
  down: '#f87171',
  flat: '#fbbf24',
  ceiling: '#e879f9',
  floor: '#22d3ee',
}

type HistoryRoom = Pick<RoomRow, 'prices' | 'history'>

/** One point per round so far (start, round 1, …); the last point is always the live price. */
export function priceSeries(room: HistoryRoom): VegRecord[] {
  const history = room.history ?? []
  return history.length ? [...history.slice(0, -1), room.prices] : [room.prices]
}

/**
 * Reference ("tham chiếu") prices to measure today's move against: the close of the
 * previous round, or the starting prices during the first round. Null before the game.
 */
export function referencePrices(room: HistoryRoom): VegRecord | null {
  const history = room.history ?? []
  if (history.length === 0) return null
  return history.length >= 2 ? history[history.length - 2] : history[0]
}

export interface PriceMove {
  delta: number
  /** Percentage change; null when the reference price is 0. */
  pct: number | null
}

export function priceMove(ref: VegRecord | null, prices: VegRecord, id: VegId): PriceMove | null {
  if (!ref) return null
  const delta = prices[id] - ref[id]
  return {
    delta,
    pct: ref[id] === 0 ? null : Math.round((delta / ref[id]) * 100),
  }
}

/** Colour of a price: limit prices win, otherwise the direction of today's move. */
export function priceTone(price: number, move: PriceMove | null): Tone {
  if (price >= MAX_PRICE) return 'ceiling'
  if (price <= MIN_PRICE) return 'floor'
  return moveTone(move)
}

export function moveTone(move: PriceMove | null): Tone {
  if (!move || move.delta === 0) return 'flat'
  return move.delta > 0 ? 'up' : 'down'
}

/** "▲ +2", "▼ −5", "= 0". */
export function formatMove(move: PriceMove): string {
  if (move.delta === 0) return '= 0'
  return move.delta > 0 ? `▲ +${move.delta}` : `▼ −${-move.delta}`
}

/** "+50%", "−100%", or "" when there is no percentage. */
export function formatPct(move: PriceMove): string {
  if (move.pct === null || move.delta === 0) return ''
  return move.pct > 0 ? `+${move.pct}%` : `−${-move.pct}%`
}
