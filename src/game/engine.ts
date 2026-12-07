import { VEG_IDS, type VegRecord, zeroRecord } from '@/game/vegetables'

export const MIN_PRICE = 0
export const MAX_PRICE = 5
/** Default number of rounds (a room created before the start dialog existed). */
export const TOTAL_ROUNDS = 6
/** The host picks the number of rounds at start; normally one per player. */
export const MIN_ROUNDS = 2
export const MAX_ROUNDS = 10
export const MAX_INCREMENT = 10

export type CrashTo = 0 | 1

/** Random permutation of {0,1,2,3,4} across the vegetables (Fisher-Yates). */
export function randomInitialPrices(rng: () => number = Math.random): VegRecord {
  const values = [0, 1, 2, 3, 4]
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  const prices = zeroRecord()
  VEG_IDS.forEach((id, idx) => {
    prices[id] = values[idx]
  })
  return prices
}

/**
 * Apply +N increments one step at a time; a step from MAX_PRICE crashes to crashTo.
 * Pure: inputs are not mutated.
 */
export function applyIncrements(
  prices: VegRecord,
  increments: VegRecord,
  crashTo: CrashTo,
): { prices: VegRecord; crashes: VegRecord } {
  const nextPrices = zeroRecord()
  const crashes = zeroRecord()
  for (const id of VEG_IDS) {
    let p = prices[id]
    for (let step = 0; step < increments[id]; step++) {
      if (p === MAX_PRICE) {
        crashes[id]++
        p = crashTo
      } else {
        p = p + 1
      }
    }
    nextPrices[id] = p
  }
  return { prices: nextPrices, crashes }
}

function isRecordInRange(x: unknown, min: number, max: number): boolean {
  if (typeof x !== 'object' || x === null) return false
  const rec = x as Record<string, unknown>
  return VEG_IDS.every((id) => {
    const v = rec[id]
    return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
  })
}

export function isValidPrices(p: unknown): p is VegRecord {
  return isRecordInRange(p, MIN_PRICE, MAX_PRICE)
}

export function isValidIncrements(i: unknown): i is VegRecord {
  return isRecordInRange(i, 0, MAX_INCREMENT)
}
