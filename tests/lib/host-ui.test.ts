import { describe, expect, it } from 'vitest'
import { MAX_PRICE } from '@/game/engine'
import { cyclePrice, errorCode, hostErrorMessage, moveVegAction, stepValue } from '@/lib/host-ui'

const prices = { tomato: 4, carrot: 1, cabbage: 3, corn: 0, eggplant: 2 }

describe('cyclePrice', () => {
  it('bumps one vegetable by 1 and leaves the others', () => {
    expect(cyclePrice(prices, 'carrot')).toEqual({ ...prices, carrot: 2 })
  })
  it('wraps from MAX_PRICE back to 0', () => {
    expect(cyclePrice({ ...prices, tomato: MAX_PRICE }, 'tomato').tomato).toBe(0)
  })
  it('does not mutate the input', () => {
    cyclePrice(prices, 'tomato')
    expect(prices.tomato).toBe(4)
  })
})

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
})

describe('moveVegAction (drag & drop on the track)', () => {
  const prices = { tomato: 1, carrot: 2, cabbage: 3, corn: 4, eggplant: 5 }

  it('sets the starting price during setup', () => {
    expect(moveVegAction({ status: 'setup', prices }, 'corn', 0)).toEqual({
      type: 'setPrices',
      prices: { ...prices, corn: 0 },
    })
  })

  it('is a manual edit while playing or finished', () => {
    for (const status of ['playing', 'finished'] as const) {
      expect(moveVegAction({ status, prices }, 'tomato', 5)).toEqual({
        type: 'manual',
        prices: { ...prices, tomato: 5 },
      })
    }
  })

  it('returns null for the same level or a level off the track', () => {
    expect(moveVegAction({ status: 'playing', prices }, 'carrot', 2)).toBeNull()
    expect(moveVegAction({ status: 'playing', prices }, 'carrot', 6)).toBeNull()
    expect(moveVegAction({ status: 'playing', prices }, 'carrot', -1)).toBeNull()
  })
})
