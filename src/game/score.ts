import { VEG_IDS, type VegRecord } from '@/game/vegetables'

export type RankedPlayer<T> = T & { score: number; rank: number }

export function score(counts: VegRecord, prices: VegRecord): number {
  let total = 0
  for (const id of VEG_IDS) total += counts[id] * prices[id]
  return total
}

export function rankPlayers<T extends { name: string; counts: VegRecord }>(
  players: T[],
  prices: VegRecord,
): RankedPlayer<T>[] {
  const sorted = players
    .map((p) => ({ ...p, score: score(p.counts, prices) }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'vi'))
  let rank = 0
  return sorted.map((p, i) => {
    if (i === 0 || p.score !== sorted[i - 1].score) rank = i + 1
    return { ...p, rank }
  })
}
