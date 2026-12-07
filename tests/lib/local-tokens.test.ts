// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearHostToken,
  clearPlayer,
  getHostToken,
  getPin,
  getPlayer,
  setHostToken,
  setPin,
  setPlayer,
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
