import { VEG_IDS, type VegId, type VegRecord } from '@/game/vegetables'

export type PriceChange = 'up' | 'down' | 'same'

/** Per-vegetable direction of a price change between two snapshots. */
export function diffPrices(prev: VegRecord, next: VegRecord): Record<VegId, PriceChange> {
  const out = {} as Record<VegId, PriceChange>
  for (const id of VEG_IDS) {
    out[id] = next[id] > prev[id] ? 'up' : next[id] < prev[id] ? 'down' : 'same'
  }
  return out
}

/**
 * Vegetables that crashed: the round advanced and the server recorded a crash for them in
 * `last_crashes` (undo / manual edits never count; a crash back to the same price still does).
 */
export function crashedVegs(
  prev: { round: number } | null,
  next: { round: number; last_crashes: VegRecord | null } | null,
): VegId[] {
  if (!prev || !next || next.round <= prev.round || !next.last_crashes) return []
  const crashes = next.last_crashes
  return VEG_IDS.filter((id) => (crashes[id] ?? 0) > 0)
}
