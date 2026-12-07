// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearHostToken,
  clearStagedRound,
  clearPlayer,
  getHostToken,
  getPin,
  getPlayer,
  getStagedRound,
  setHostToken,
  setPin,
  setPlayer,
  setStagedRound,
} from '@/lib/local-tokens'

describe('local-tokens', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips the host token', () => {
    expect(getHostToken('ABC')).toBeNull()
    setHostToken('ABC', 'tok')
    expect(getHostToken('ABC')).toBe('tok')
    expect(localStorage.getItem('vs:host:ABC')).toBe('tok')
  })

  it('clears the host token', () => {
    setHostToken('ABC', 'tok')
    clearHostToken('ABC')
    expect(getHostToken('ABC')).toBeNull()
  })

  it('round-trips and clears the player', () => {
    expect(getPlayer('ABC')).toBeNull()
    setPlayer('ABC', { playerId: 'p1', playerToken: 't1' })
    expect(getPlayer('ABC')).toEqual({ playerId: 'p1', playerToken: 't1' })
    clearPlayer('ABC')
    expect(getPlayer('ABC')).toBeNull()
  })

  it('round-trips the pin', () => {
    setPin('ABC', '1234')
    expect(getPin('ABC')).toBe('1234')
    expect(localStorage.getItem('vs:pin:ABC')).toBe('1234')
  })

  it('isolates values per room code', () => {
    setHostToken('AAA', 'a')
    setHostToken('BBB', 'b')
    setPlayer('AAA', { playerId: 'p', playerToken: 't' })
    expect(getHostToken('AAA')).toBe('a')
    expect(getHostToken('BBB')).toBe('b')
    expect(getPlayer('BBB')).toBeNull()
  })

  it('returns null for corrupt player JSON', () => {
    localStorage.setItem('vs:player:ABC', '{oops')
    expect(getPlayer('ABC')).toBeNull()
  })
})

describe('staged round', () => {
  beforeEach(() => localStorage.clear())
  const inc = { tomato: 2, carrot: 0, cabbage: 6, corn: 0, eggplant: 1 }

  it('round-trips per room round and clears', () => {
    expect(getStagedRound('ABC', 'r1:2')).toBeNull()
    setStagedRound('ABC', 'r1:2', { inc, tornado: true })
    expect(getStagedRound('ABC', 'r1:2')).toEqual({ inc, tornado: true })
    // another round of the same room: nothing staged there
    expect(getStagedRound('ABC', 'r1:3')).toBeNull()
    clearStagedRound('ABC')
    expect(getStagedRound('ABC', 'r1:2')).toBeNull()
  })

  it('keeps only one round per room', () => {
    setStagedRound('ABC', 'r1:2', { inc, tornado: false })
    setStagedRound('ABC', 'r1:3', { inc: { ...inc, tomato: 1 }, tornado: false })
    expect(getStagedRound('ABC', 'r1:2')).toBeNull()
    expect(getStagedRound('ABC', 'r1:3')?.inc.tomato).toBe(1)
  })

  it('reads a value saved before the tornado existed as no tornado', () => {
    localStorage.setItem('vs:stage:ABC', JSON.stringify({ round: 'r1:2', inc }))
    expect(getStagedRound('ABC', 'r1:2')).toEqual({ inc, tornado: false })
  })

  it('ignores a corrupt or out-of-range value', () => {
    localStorage.setItem('vs:stage:ABC', '{"round":"r1:2","inc":{"tomato":99}}')
    expect(getStagedRound('ABC', 'r1:2')).toBeNull()
    localStorage.setItem('vs:stage:ABC', 'nope')
    expect(getStagedRound('ABC', 'r1:2')).toBeNull()
  })
})
