import { describe, expect, it } from 'vitest'
import { zeroRecord } from '@/game/vegetables'
import {
  formatMove,
  formatPct,
  moveTone,
  priceMove,
  priceSeries,
  priceTone,
  referencePrices,
} from '@/lib/market'

const p = (corn: number) => ({ ...zeroRecord(), corn })

describe('market helpers', () => {
  it('priceSeries ends at the live price and falls back to it during setup', () => {
    expect(priceSeries({ prices: p(3), history: [] })).toEqual([p(3)])
    expect(priceSeries({ prices: p(4), history: [p(0), p(2)] })).toEqual([p(0), p(4)])
  })

  it('referencePrices is the previous close, the start in round 1, null in setup', () => {
    expect(referencePrices({ prices: p(0), history: [] })).toBeNull()
    expect(referencePrices({ prices: p(2), history: [p(2)] })).toEqual(p(2))
    expect(referencePrices({ prices: p(5), history: [p(0), p(2), p(5)] })).toEqual(p(2))
  })

  it('priceMove gives delta and percentage (none from 0)', () => {
    expect(priceMove(p(2), p(3), 'corn')).toEqual({ delta: 1, pct: 50 })
    expect(priceMove(p(5), p(0), 'corn')).toEqual({ delta: -5, pct: -100 })
    expect(priceMove(p(0), p(2), 'corn')).toEqual({ delta: 2, pct: null })
    expect(priceMove(null, p(2), 'corn')).toBeNull()
  })

  it('tones: ceiling at 5, floor at 0, else by direction', () => {
    expect(priceTone(5, { delta: 1, pct: 25 })).toBe('ceiling')
    expect(priceTone(0, { delta: -5, pct: -100 })).toBe('floor')
    expect(priceTone(3, { delta: 1, pct: 50 })).toBe('up')
    expect(priceTone(3, { delta: -1, pct: -25 })).toBe('down')
    expect(priceTone(3, { delta: 0, pct: 0 })).toBe('flat')
    expect(priceTone(3, null)).toBe('flat')
    expect(moveTone({ delta: -5, pct: -100 })).toBe('down')
  })

  it('formats moves like a stock board', () => {
    expect(formatMove({ delta: 2, pct: null })).toBe('▲ +2')
    expect(formatMove({ delta: -5, pct: -100 })).toBe('▼ −5')
    expect(formatMove({ delta: 0, pct: 0 })).toBe('= 0')
    expect(formatPct({ delta: 1, pct: 50 })).toBe('+50%')
    expect(formatPct({ delta: -5, pct: -100 })).toBe('−100%')
    expect(formatPct({ delta: 2, pct: null })).toBe('')
  })
})
