import type { VegRecord } from '@/game/vegetables'

/**
 * Price history of a game: entry 0 = prices when the game started, entry i = prices at the
 * end of round i. Invariant while playing: the last entry equals the current prices.
 * Empty during setup.
 */
export type PriceHistory = VegRecord[]

/** A round was confirmed: append its closing prices. */
export function pushRound(
  history: PriceHistory,
  before: VegRecord,
  after: VegRecord,
): PriceHistory {
  // Rooms created before history existed start from the prices just before this round.
  return history.length ? [...history, after] : [before, after]
}

/** Prices were edited by hand (or a manual edit undone): the current point moves. */
export function replaceLast(history: PriceHistory, prices: VegRecord): PriceHistory {
  return [...history.slice(0, -1), prices]
}

/** A round was undone: drop its closing prices. */
export function popRound(history: PriceHistory): PriceHistory {
  return history.slice(0, -1)
}
