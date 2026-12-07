import { applyIncrements, MAX_INCREMENT, MAX_PRICE, type CrashTo } from '@/game/engine'
import { VEG_IDS, zeroRecord, type VegId, type VegRecord } from '@/game/vegetables'

export type PadAction =
  | { type: 'add' | 'remove'; id: VegId }
  | { type: 'set'; id: VegId; value: number }
  | { type: 'reset' }

/**
 * Round increments entered by the host: 0..MAX_INCREMENT per vegetable. Tapping adds or
 * removes one; dragging a token on the price track sets the whole value.
 */
export function padReducer(state: VegRecord, action: PadAction): VegRecord {
  if (action.type === 'reset') return zeroRecord()
  const raw =
    action.type === 'set'
      ? action.value
      : state[action.id] + (action.type === 'add' ? 1 : -1)
  const value = Math.min(MAX_INCREMENT, Math.max(0, raw))
  return value === state[action.id] ? state : { ...state, [action.id]: value }
}

/**
 * +1 steps that take a price from `from` to `to` this round. Prices only rise, so a lower
 * target means passing the ceiling and crashing to `crashTo` first. Null when unreachable
 * (a target below the crash price).
 */
export function stepsTo(from: number, to: number, crashTo: CrashTo): number | null {
  if (to >= from) return to - from
  if (to < crashTo) return null
  return MAX_PRICE - from + 1 + (to - crashTo)
}

export const hasIncrements = (inc: VegRecord): boolean => VEG_IDS.some((id) => inc[id] > 0)

export interface PreviewCell {
  from: number
  to: number
  crashes: number
}

/** What confirming the round would do, per vegetable (same engine as the server). */
export function previewRound(
  prices: VegRecord,
  inc: VegRecord,
  crashTo: CrashTo,
): Record<VegId, PreviewCell> {
  const { prices: next, crashes } = applyIncrements(prices, inc, crashTo)
  const out = {} as Record<VegId, PreviewCell>
  for (const id of VEG_IDS) out[id] = { from: prices[id], to: next[id], crashes: crashes[id] }
  return out
}
