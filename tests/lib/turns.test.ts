import { describe, expect, it } from 'vitest'
import { zeroRecord } from '@/game/vegetables'
import { currentTurns, defaultRounds, movePlayer, orderedPlayers, roundSlots } from '@/lib/turns'
import type { PlayerRow } from '@/server/store'

const p = (id: string): PlayerRow => ({
  id,
  room_id: 'r',
  name: id.toUpperCase(),
  counts: zeroRecord(),
  updated_at: '',
})
const players = [p('a'), p('b'), p('c')]
const room = (status: 'setup' | 'playing' | 'finished', round: number, total = 3) => ({
  status,
  round,
  total_rounds: total,
  turn_order: ['b', 'a', 'c'],
})

describe('turns', () => {
  it('defaultRounds is one per player within 2..10', () => {
    expect(defaultRounds(4)).toBe(4)
    expect(defaultRounds(0)).toBe(2)
    expect(defaultRounds(1)).toBe(2)
    expect(defaultRounds(15)).toBe(10)
  })

  it('round r is led by the r-th player of the turn order, wrapping around', () => {
    const slots = roundSlots(room('playing', 1, 5), players)
    expect(slots.map((s) => s.leader?.id)).toEqual(['b', 'a', 'c', 'b', 'a'])
    expect(slots.map((s) => s.state)).toEqual(['done', 'current', 'upcoming', 'upcoming', 'upcoming'])
  })

  it('current and next first players; no next in the last round', () => {
    expect(currentTurns(room('playing', 0), players)).toMatchObject({
      current: { round: 1, leader: { id: 'b' } },
      next: { round: 2, leader: { id: 'a' } },
    })
    expect(currentTurns(room('playing', 2), players)).toMatchObject({
      current: { round: 3, leader: { id: 'c' } },
      next: null,
    })
  })

  it('setup has no slots; finished marks every round done', () => {
    expect(roundSlots(room('setup', 0), players)).toEqual([])
    expect(roundSlots(room('finished', 3), players).every((s) => s.state === 'done')).toBe(true)
    expect(currentTurns(room('finished', 3), players)).toEqual({ current: null, next: null })
  })

  it('deleted players drop out of the order; no players gives no leader', () => {
    expect(orderedPlayers(room('playing', 0), [p('a'), p('c')]).map((x) => x.id)).toEqual([
      'a',
      'c',
    ])
    expect(roundSlots(room('playing', 0), [])[0].leader).toBeNull()
  })

  it('movePlayer swaps with the neighbour and ignores the ends', () => {
    expect(movePlayer(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c'])
    expect(movePlayer(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b'])
    expect(movePlayer(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
    expect(movePlayer(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c'])
  })
})
