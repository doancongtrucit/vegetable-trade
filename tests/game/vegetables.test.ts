import { describe, expect, it } from 'vitest'
import { VEG_IDS, VEGETABLES, zeroRecord } from '@/game/vegetables'

describe('vegetables config', () => {
  it('has 5 unique vegetable ids in the expected order', () => {
    expect(VEG_IDS).toHaveLength(5)
    expect(new Set(VEG_IDS).size).toBe(5)
    expect([...VEG_IDS]).toEqual(['tomato', 'carrot', 'cabbage', 'corn', 'eggplant'])
  })

  it('has a display entry with a non-empty name for every id', () => {
    for (const id of VEG_IDS) {
      expect(VEGETABLES[id].name.length).toBeGreaterThan(0)
      expect(VEGETABLES[id].color.length).toBeGreaterThan(0)
      expect(VEGETABLES[id].emoji.length).toBeGreaterThan(0)
    }
  })

  it('zeroRecord returns all zeros', () => {
    expect(zeroRecord()).toEqual({ tomato: 0, carrot: 0, cabbage: 0, corn: 0, eggplant: 0 })
  })

  it('zeroRecord returns a fresh object each call', () => {
    expect(zeroRecord()).not.toBe(zeroRecord())
  })
})
