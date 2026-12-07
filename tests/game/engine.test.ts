import { describe, expect, it } from 'vitest'
import {
  applyIncrements,
  isValidIncrements,
  isValidPrices,
  MAX_PRICE,
  MIN_PRICE,
  priceLevels,
  randomInitialPrices,
  TOTAL_ROUNDS,
} from '@/game/engine'
import { VEG_IDS, zeroRecord } from '@/game/vegetables'

function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

describe('constants', () => {
  it('exposes price bounds and round count', () => {
    expect(MIN_PRICE).toBe(0)
    expect(MAX_PRICE).toBe(5)
    expect(TOTAL_ROUNDS).toBe(6)
  })
})

describe('randomInitialPrices', () => {
  it('is always a permutation of 0..4', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const p = randomInitialPrices(mulberry32(seed))
      expect(VEG_IDS.map((id) => p[id]).sort()).toEqual([0, 1, 2, 3, 4])
    }
  })

  it('works with the default rng', () => {
    const p = randomInitialPrices()
    expect(VEG_IDS.map((id) => p[id]).sort()).toEqual([0, 1, 2, 3, 4])
  })
})

describe('applyIncrements', () => {
  it('crashes sequentially: 4 +3 -> 1', () => {
    const r = applyIncrements({ ...zeroRecord(), tomato: 4 }, { ...zeroRecord(), tomato: 3 }, 0)
    expect(r.prices.tomato).toBe(1)
    expect(r.crashes.tomato).toBe(1)
  })

  it('crashes to 1 when crashTo is 1', () => {
    const r = applyIncrements({ ...zeroRecord(), tomato: 5 }, { ...zeroRecord(), tomato: 1 }, 1)
    expect(r.prices.tomato).toBe(1)
    expect(r.crashes.tomato).toBe(1)
  })

  it('handles large increments with a single crash', () => {
    const r = applyIncrements(zeroRecord(), { ...zeroRecord(), tomato: 10 }, 0)
    expect(r.prices.tomato).toBe(4)
    expect(r.crashes.tomato).toBe(1)
  })

  it('can crash multiple times in one round', () => {
    const r = applyIncrements({ ...zeroRecord(), tomato: 5 }, { ...zeroRecord(), tomato: 7 }, 0)
    expect(r.prices.tomato).toBe(0)
    expect(r.crashes.tomato).toBe(2)
  })

  it('leaves prices unchanged with zero increments and does not mutate inputs', () => {
    const prices = { tomato: 1, carrot: 2, cabbage: 3, corn: 4, eggplant: 5 }
    const incs = zeroRecord()
    const r = applyIncrements(prices, incs, 0)
    expect(r.prices).toEqual({ tomato: 1, carrot: 2, cabbage: 3, corn: 4, eggplant: 5 })
    expect(r.crashes).toEqual(zeroRecord())
    expect(prices).toEqual({ tomato: 1, carrot: 2, cabbage: 3, corn: 4, eggplant: 5 })
    expect(incs).toEqual(zeroRecord())
    expect(r.prices).not.toBe(prices)
  })
})

describe('isValidPrices', () => {
  const ok = { tomato: 0, carrot: 5, cabbage: 2, corn: 3, eggplant: 1 }
  it('accepts valid prices', () => {
    expect(isValidPrices(ok)).toBe(true)
  })
  it('rejects bad values and missing keys', () => {
    expect(isValidPrices({ ...ok, tomato: 6 })).toBe(false)
    expect(isValidPrices({ ...ok, tomato: -1 })).toBe(false)
    expect(isValidPrices({ ...ok, tomato: 2.5 })).toBe(false)
    const { corn: _corn, ...missing } = ok
    expect(isValidPrices(missing)).toBe(false)
    expect(isValidPrices(null)).toBe(false)
    expect(isValidPrices('x')).toBe(false)
  })
})

describe('isValidIncrements', () => {
  it('accepts all zeros and 10', () => {
    expect(isValidIncrements(zeroRecord())).toBe(true)
    expect(isValidIncrements({ ...zeroRecord(), corn: 10 })).toBe(true)
  })
  it('rejects bad values and missing keys', () => {
    expect(isValidIncrements({ ...zeroRecord(), tomato: 11 })).toBe(false)
    expect(isValidIncrements({ ...zeroRecord(), tomato: -1 })).toBe(false)
    expect(isValidIncrements({ ...zeroRecord(), tomato: 1.5 })).toBe(false)
    const { corn: _corn, ...missing } = zeroRecord()
    expect(isValidIncrements(missing)).toBe(false)
    expect(isValidIncrements(undefined)).toBe(false)
  })
})

describe('market mode and tornado', () => {
  const one = (price: number, steps: number, rules: Parameters<typeof applyIncrements>[3]) =>
    applyIncrements(
      { ...zeroRecord(), tomato: price },
      { ...zeroRecord(), tomato: steps },
      0,
      rules,
    )

  it('market mode skips 4: 3 → 5, and 5 still crashes', () => {
    expect(priceLevels(true)).toEqual([0, 1, 2, 3, 5])
    expect(one(3, 1, { market: true }).prices.tomato).toBe(5)
    expect(one(2, 2, { market: true }).prices.tomato).toBe(5)
    expect(one(3, 2, { market: true })).toMatchObject({ prices: { tomato: 0 }, crashes: { tomato: 1 } })
    expect(one(3, 1, {}).prices.tomato).toBe(4)
  })

  it('tornado: a price at the ceiling stays there, nothing crashes', () => {
    expect(one(4, 3, { tornado: true })).toMatchObject({ prices: { tomato: 5 }, crashes: { tomato: 0 } })
    expect(one(3, 2, { market: true, tornado: true }).prices.tomato).toBe(5)
    expect(one(1, 2, { tornado: true }).prices.tomato).toBe(3)
  })

  it('isValidPrices rejects 4 in market mode only', () => {
    const p = { tomato: 4, carrot: 5, cabbage: 0, corn: 1, eggplant: 3 }
    expect(isValidPrices(p)).toBe(true)
    expect(isValidPrices(p, true)).toBe(false)
    expect(isValidPrices({ ...p, tomato: 2 }, true)).toBe(true)
  })
})
