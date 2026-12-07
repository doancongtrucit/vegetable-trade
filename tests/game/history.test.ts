import { describe, expect, it } from 'vitest'
import { popRound, pushRound, replaceLast } from '@/game/history'
import { zeroRecord } from '@/game/vegetables'

const p = (corn: number) => ({ ...zeroRecord(), corn })

describe('price history', () => {
  it('pushRound appends the closing prices', () => {
    expect(pushRound([p(0)], p(0), p(2))).toEqual([p(0), p(2)])
  })

  it('pushRound on an empty history (old rooms) starts from the prices before the round', () => {
    expect(pushRound([], p(1), p(3))).toEqual([p(1), p(3)])
  })

  it('replaceLast moves the current point and never mutates', () => {
    const h = [p(0), p(2)]
    expect(replaceLast(h, p(5))).toEqual([p(0), p(5)])
    expect(h).toEqual([p(0), p(2)])
    expect(replaceLast([], p(4))).toEqual([p(4)])
  })

  it('popRound drops the last round', () => {
    expect(popRound([p(0), p(2)])).toEqual([p(0)])
  })
})
