import { describe, expect, it } from 'vitest'
import { MAX_INCREMENT } from '@/game/engine'
import { zeroRecord } from '@/game/vegetables'
import { hasIncrements, padReducer, previewRound } from '@/lib/increment-pad'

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
