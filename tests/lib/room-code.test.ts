import { describe, expect, it } from 'vitest'
import { normalizeRoomCode } from '@/lib/room-code'

describe('normalizeRoomCode', () => {
  it('accepts the bare 4 digits', () => {
    expect(normalizeRoomCode('4821')).toBe('RAU-4821')
  })
  it('accepts the full code in any case, with or without the dash', () => {
    expect(normalizeRoomCode('RAU-4821')).toBe('RAU-4821')
    expect(normalizeRoomCode('rau-0420')).toBe('RAU-0420')
    expect(normalizeRoomCode('Rau4821')).toBe('RAU-4821')
  })
  it('ignores surrounding and inner spaces', () => {
    expect(normalizeRoomCode('  rau - 4821 ')).toBe('RAU-4821')
    expect(normalizeRoomCode('48 21')).toBe('RAU-4821')
  })
  it('rejects anything else', () => {
    for (const bad of ['', '482', '48211', 'ABC-4821', 'RAU-48a1', 'RAU--4821']) {
      expect(normalizeRoomCode(bad)).toBeNull()
    }
  })
})
