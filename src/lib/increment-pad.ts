import { applyIncrements, MAX_INCREMENT, type CrashTo } from '@/game/engine'
import { VEG_IDS, zeroRecord, type VegId, type VegRecord } from '@/game/vegetables'

export type PadAction = { type: 'add' | 'remove'; id: VegId } | { type: 'reset' }

/** Round increments being tapped in by the host: 0..MAX_INCREMENT per vegetable. */
export function padReducer(state: VegRecord, action: PadAction): VegRecord {
  if (action.type === 'reset') return zeroRecord()
  const delta = action.type === 'add' ? 1 : -1
  const value = Math.min(MAX_INCREMENT, Math.max(0, state[action.id] + delta))
  return value === state[action.id] ? state : { ...state, [action.id]: value }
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
