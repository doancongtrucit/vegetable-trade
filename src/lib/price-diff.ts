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

/** Vegetables that crashed: price went down while the round advanced (undo/manual edits never count). */
export function crashedVegs(
  prev: { prices: VegRecord; round: number } | null,
  next: { prices: VegRecord; round: number } | null,
): VegId[] {
  if (!prev || !next || next.round <= prev.round) return []
  const diff = diffPrices(prev.prices, next.prices)
  return VEG_IDS.filter((id) => diff[id] === 'down')
}
