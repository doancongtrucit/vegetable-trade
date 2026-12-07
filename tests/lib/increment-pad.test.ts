import { describe, expect, it } from 'vitest'
import { MAX_INCREMENT } from '@/game/engine'
import { zeroRecord } from '@/game/vegetables'
import { hasIncrements, padReducer, previewRound, stepsTo } from '@/lib/increment-pad'

describe('padReducer', () => {
  it('adds one per tap', () => {
    let s = zeroRecord()
    s = padReducer(s, { type: 'add', id: 'tomato' })
    s = padReducer(s, { type: 'add', id: 'tomato' })
    expect(s.tomato).toBe(2)
    expect(s.carrot).toBe(0)
  })

  it('removes one but never goes below 0', () => {
    let s = padReducer(zeroRecord(), { type: 'add', id: 'corn' })
    s = padReducer(s, { type: 'remove', id: 'corn' })
    s = padReducer(s, { type: 'remove', id: 'corn' })
    expect(s.corn).toBe(0)
  })

  it(`caps each vegetable at MAX_INCREMENT (${MAX_INCREMENT})`, () => {
    let s = zeroRecord()
    for (let i = 0; i < MAX_INCREMENT + 5; i++) s = padReducer(s, { type: 'add', id: 'cabbage' })
    expect(s.cabbage).toBe(MAX_INCREMENT)
  })

  it('resets to zero', () => {
    const s = padReducer({ ...zeroRecord(), eggplant: 3 }, { type: 'reset' })
    expect(s).toEqual(zeroRecord())
  })

  it('does not mutate the input', () => {
    const s = zeroRecord()
    padReducer(s, { type: 'add', id: 'tomato' })
    expect(s.tomato).toBe(0)
  })

  it('set replaces one vegetable (drag on the track), clamped to 0..MAX_INCREMENT', () => {
    let s = padReducer(zeroRecord(), { type: 'set', id: 'corn', value: 3 })
    expect(s.corn).toBe(3)
    s = padReducer(s, { type: 'set', id: 'corn', value: 0 })
    expect(s.corn).toBe(0)
    expect(padReducer(s, { type: 'set', id: 'corn', value: 99 }).corn).toBe(MAX_INCREMENT)
  })
})

describe('stepsTo', () => {
  it('counts +1 steps straight up', () => {
    expect(stepsTo(1, 4, 0)).toBe(3)
    expect(stepsTo(2, 2, 0)).toBe(0)
  })

  it('a lower target goes through the crash at the ceiling', () => {
    // 4 → 5 → crash to 0 → 1 → 2
    expect(stepsTo(4, 2, 0)).toBe(4)
    expect(previewRound({ ...zeroRecord(), tomato: 4 }, { ...zeroRecord(), tomato: 4 }, 0).tomato)
      .toEqual({ from: 4, to: 2, crashes: 1 })
    // 3 → 4 → 5 → crash to 1
    expect(stepsTo(3, 1, 1)).toBe(3)
  })

  it('is null when the target cannot be reached (below the crash price)', () => {
    expect(stepsTo(3, 0, 1)).toBeNull()
  })

  it('market mode: 3 → 5 is one step, 4 cannot be reached', () => {
    expect(stepsTo(3, 5, 0, { market: true })).toBe(1)
    expect(stepsTo(2, 4, 0, { market: true })).toBeNull()
    // 3 → 5 → crash to 0 → 1
    expect(stepsTo(3, 1, 0, { market: true })).toBe(3)
  })

  it('tornado: no lower target (nothing crashes), the ceiling stays reachable', () => {
    expect(stepsTo(4, 2, 0, { tornado: true })).toBeNull()
    expect(stepsTo(5, 5, 0, { tornado: true })).toBe(0)
    expect(stepsTo(3, 5, 0, { tornado: true })).toBe(2)
  })
})

describe('hasIncrements', () => {
  it('is false for all zeros and true otherwise', () => {
    expect(hasIncrements(zeroRecord())).toBe(false)
    expect(hasIncrements({ ...zeroRecord(), carrot: 1 })).toBe(true)
  })

  it('is false again after tapping + then − (confirm stays disabled)', () => {
    const s1 = padReducer(zeroRecord(), { type: 'add', id: 'carrot' })
    expect(hasIncrements(padReducer(s1, { type: 'remove', id: 'carrot' }))).toBe(false)
  })
})

describe('previewRound', () => {
  it('shows new prices and flags vegetables that will crash', () => {
    const prices = { tomato: 4, carrot: 1, cabbage: 3, corn: 0, eggplant: 2 }
    const inc = { ...zeroRecord(), tomato: 2, carrot: 1 }
    const p = previewRound(prices, inc, 0)
    expect(p.tomato).toEqual({ from: 4, to: 0, crashes: 1 })
    expect(p.carrot).toEqual({ from: 1, to: 2, crashes: 0 })
    expect(p.corn).toEqual({ from: 0, to: 0, crashes: 0 })
  })

  it('respects crashTo 1', () => {
    const prices = { tomato: 5, carrot: 1, cabbage: 3, corn: 0, eggplant: 2 }
    expect(previewRound(prices, { ...zeroRecord(), tomato: 1 }, 1).tomato.to).toBe(1)
  })
})
