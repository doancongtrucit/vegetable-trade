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

/** Price the market card skips: "Biến động thị trường" goes 3 → 5. */
export const MARKET_SKIPPED_PRICE = 4

export interface PriceRules {
  /** "Biến động thị trường" mode (chosen at start): the track is 0-1-2-3-5, no 4. */
  market?: boolean
  /** "Lốc xoáy" played this round: nothing crashes, a price at the ceiling stays there. */
  tornado?: boolean
}

/** The prices on the track, low to high. */
export const priceLevels = (market = false): number[] =>
  Array.from({ length: MAX_PRICE - MIN_PRICE + 1 }, (_, i) => MIN_PRICE + i).filter(
    (p) => !market || p !== MARKET_SKIPPED_PRICE,
  )

/** One +1 step: up a level; from MAX_PRICE it crashes to crashTo (or stays, with a tornado). */
export function stepPrice(
  p: number,
  crashTo: CrashTo,
  rules: PriceRules = {},
): { price: number; crashed: boolean } {
  if (p >= MAX_PRICE) {
    return rules.tornado ? { price: MAX_PRICE, crashed: false } : { price: crashTo, crashed: true }
  }
  const next = p + 1
  return { price: rules.market && next === MARKET_SKIPPED_PRICE ? next + 1 : next, crashed: false }
}

/**
 * Apply +N increments one step at a time (see stepPrice). Pure: inputs are not mutated.
 */
export function applyIncrements(
  prices: VegRecord,
  increments: VegRecord,
  crashTo: CrashTo,
  rules: PriceRules = {},
): { prices: VegRecord; crashes: VegRecord } {
  const nextPrices = zeroRecord()
  const crashes = zeroRecord()
  for (const id of VEG_IDS) {
    let p = prices[id]
    for (let step = 0; step < increments[id]; step++) {
      const s = stepPrice(p, crashTo, rules)
      if (s.crashed) crashes[id]++
      p = s.price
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

/** In range, and on the track (no 4 in market mode). */
export function isValidPrices(p: unknown, market = false): p is VegRecord {
  if (!isRecordInRange(p, MIN_PRICE, MAX_PRICE)) return false
  const levels = priceLevels(market)
  return VEG_IDS.every((id) => levels.includes((p as VegRecord)[id]))
}

export function isValidIncrements(i: unknown): i is VegRecord {
  return isRecordInRange(i, 0, MAX_INCREMENT)
}
