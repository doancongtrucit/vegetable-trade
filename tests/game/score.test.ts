import { describe, expect, it } from 'vitest'
import { rankPlayers, score } from '@/game/score'
import type { VegRecord } from '@/game/vegetables'
import { zeroRecord } from '@/game/vegetables'

const prices: VegRecord = { tomato: 4, carrot: 5, cabbage: 3, corn: 2, eggplant: 6 }

function player(name: string, counts: Partial<VegRecord>) {
  return { name, counts: { ...zeroRecord(), ...counts } }
}

describe('score', () => {
  it('sums count x price over all vegetables', () => {
    expect(score({ ...zeroRecord(), tomato: 3, carrot: 2 }, prices)).toBe(22)
  })

  it('is 0 for empty holdings', () => {
    expect(score(zeroRecord(), prices)).toBe(0)
  })
})

describe('rankPlayers', () => {
  it('returns [] for an empty list', () => {
    expect(rankPlayers([], prices)).toEqual([])
  })

  it('sorts by score desc and assigns ranks', () => {
    const ranked = rankPlayers(
      [player('B', { tomato: 1 }), player('A', { tomato: 3 }), player('C', { tomato: 2 })],
      prices,
    )
    expect(ranked.map((p) => [p.name, p.score, p.rank])).toEqual([
      ['A', 12, 1],
      ['C', 8, 2],
      ['B', 4, 3],
    ])
  })

  it('gives tied scores the same rank (1,1,3) ordered by name', () => {
    const ranked = rankPlayers(
      [player('Zed', { tomato: 1 }), player('Bình', { tomato: 5 }), player('An', { tomato: 5 })],
      prices,
    )
    expect(ranked.map((p) => [p.name, p.rank])).toEqual([
      ['An', 1],
      ['Bình', 1],
      ['Zed', 3],
    ])
  })

  it('does not mutate the input array', () => {
    const input = [player('B', { tomato: 1 }), player('A', { tomato: 3 })]
    rankPlayers(input, prices)
    expect(input.map((p) => p.name)).toEqual(['B', 'A'])
  })
})
