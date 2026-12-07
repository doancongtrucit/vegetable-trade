import { describe, expect, it } from 'vitest'
import { errorCode, hostErrorMessage, moveVegAction, stepValue } from '@/lib/host-ui'

describe('stepValue', () => {
  it('clamps within [min, max]', () => {
    expect(stepValue(5, 1, 0, 5)).toBe(5)
    expect(stepValue(0, -1, 0, 5)).toBe(0)
    expect(stepValue(2, 1, 0, 5)).toBe(3)
  })
})

describe('errorCode', () => {
  it('reads the message of an Error', () => {
    expect(errorCode(new Error('CONFLICT'))).toBe('CONFLICT')
  })
  it('falls back to UNKNOWN', () => {
    expect(errorCode('nope')).toBe('UNKNOWN')
  })
})

describe('hostErrorMessage', () => {
  it('maps stale-state errors to the refresh hint', () => {
    expect(hostErrorMessage('CONFLICT')).toBe('Giá vừa được cập nhật, kiểm tra lại')
    expect(hostErrorMessage('WRONG_STATUS')).toBe('Giá vừa được cập nhật, kiểm tra lại')
  })
  it('maps undo and lost-host errors', () => {
    expect(hostErrorMessage('NOTHING_TO_UNDO')).toBe('Không còn gì để hoàn tác')
    expect(hostErrorMessage('FORBIDDEN')).toBe('Bạn đã mất quyền Host')
  })
  it('has a generic fallback', () => {
    expect(hostErrorMessage('HTTP_500')).toMatch(/thử lại/)
  })
  it('speaks English for lang en', () => {
    expect(hostErrorMessage('FORBIDDEN', 'en')).toBe('You are no longer the host')
    expect(hostErrorMessage('HTTP_500', 'en')).toMatch(/try again/)
  })
})

describe('moveVegAction (drag & drop on the track)', () => {
  const prices = { tomato: 1, carrot: 2, cabbage: 3, corn: 4, eggplant: 5 }
  const room = (status: 'setup' | 'playing' | 'finished') => ({
    status,
    prices,
    crash_to: 0 as const,
    market_mode: false,
  })

  it('does nothing during setup: every game starts at price 0', () => {
    expect(moveVegAction(room('setup'), 'corn', 0)).toBeNull()
  })

  it('while playing, stages the +1 steps of the round (confirmed with the round)', () => {
    expect(moveVegAction(room('playing'), 'tomato', 4)).toEqual({ kind: 'stage', id: 'tomato', steps: 3 })
    // lower = through the crash: 4 → 5 → 0 → 1
    expect(moveVegAction(room('playing'), 'corn', 1)).toEqual({ kind: 'stage', id: 'corn', steps: 3 })
    // back to its price: un-stage
    expect(moveVegAction(room('playing'), 'carrot', 2)).toEqual({ kind: 'stage', id: 'carrot', steps: 0 })
  })

  it('while playing, a target below the crash price is unreachable', () => {
    expect(moveVegAction({ ...room('playing'), crash_to: 1 }, 'corn', 0)).toEqual({
      kind: 'unreachable',
    })
  })

  it('after the game, is a manual edit', () => {
    expect(moveVegAction(room('finished'), 'tomato', 5)).toEqual({
      kind: 'action',
      action: { type: 'manual', prices: { ...prices, tomato: 5 } },
    })
    expect(moveVegAction(room('finished'), 'carrot', 2)).toBeNull()
  })

  it('returns null for a level off the track', () => {
    expect(moveVegAction(room('playing'), 'carrot', 6)).toBeNull()
    expect(moveVegAction(room('playing'), 'carrot', -1)).toBeNull()
  })

  it('market mode: row 4 does not exist, 3 → 5 is one step', () => {
    const market = { ...room('playing'), market_mode: true }
    expect(moveVegAction(market, 'cabbage', 4)).toBeNull()
    expect(moveVegAction(market, 'cabbage', 5)).toEqual({ kind: 'stage', id: 'cabbage', steps: 1 })
  })

  it('tornado round: a lower row is unreachable (nothing crashes)', () => {
    expect(moveVegAction(room('playing'), 'corn', 1, true)).toEqual({ kind: 'unreachable' })
    expect(moveVegAction(room('playing'), 'corn', 5, true)).toEqual({ kind: 'stage', id: 'corn', steps: 1 })
  })
})
