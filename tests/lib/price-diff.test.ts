import { describe, expect, it } from 'vitest'
import { diffPrices } from '@/lib/price-diff'
import type { VegRecord } from '@/game/vegetables'

const rec = (tomato: number, carrot = 2, cabbage = 2, corn = 2, eggplant = 2): VegRecord => ({
  tomato,
  carrot,
  cabbage,
  corn,
  eggplant,
})

describe('diffPrices', () => {
  it('marks a price drop as down', () => {
    expect(diffPrices(rec(5), rec(0)).tomato).toBe('down')
  })
  it('marks a price rise as up', () => {
    expect(diffPrices(rec(1), rec(3)).tomato).toBe('up')
  })
  it('marks an unchanged price as same', () => {
    expect(diffPrices(rec(4), rec(4)).tomato).toBe('same')
  })
  it('covers every vegetable', () => {
    expect(diffPrices(rec(0, 1, 2, 3, 4), rec(0, 2, 1, 3, 5))).toEqual({
      tomato: 'same',
      carrot: 'up',
      cabbage: 'down',
      corn: 'same',
      eggplant: 'up',
    })
  })
})
