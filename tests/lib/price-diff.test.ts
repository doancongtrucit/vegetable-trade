import { describe, expect, it } from 'vitest'
import { crashedVegs, diffPrices } from '@/lib/price-diff'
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

describe('crashedVegs', () => {
  const at = (round: number, last_crashes: VegRecord | null) => ({ round, last_crashes })

  it('reports vegetables with a recorded crash when the round advanced', () => {
    expect(crashedVegs(at(1, null), at(2, rec(1, 0, 2, 0, 0)))).toEqual(['tomato', 'cabbage'])
  })
  it('counts a crash even if the price ended where it started', () => {
    // e.g. 4 -> crash to 0 -> +4 back to 4: price diff is "same" but it crashed
    expect(crashedVegs(at(1, null), at(2, rec(1, 0, 0, 0, 0)))).toEqual(['tomato'])
  })
  it('ignores a price drop without a recorded crash', () => {
    expect(crashedVegs(at(1, null), at(2, rec(0, 0, 0, 0, 0)))).toEqual([])
    expect(crashedVegs(at(1, null), at(2, null))).toEqual([])
  })
  it('never reports crashes when the round did not advance (undo / manual / setup)', () => {
    expect(crashedVegs(at(2, null), at(2, rec(1, 1, 1, 1, 1)))).toEqual([])
    expect(crashedVegs(at(3, null), at(2, rec(1, 1, 1, 1, 1)))).toEqual([])
  })
  it('needs both snapshots', () => {
    expect(crashedVegs(null, at(1, rec(1, 1, 1, 1, 1)))).toEqual([])
    expect(crashedVegs(at(0, null), null)).toEqual([])
  })
})
