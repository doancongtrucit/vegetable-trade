import { describe, expect, it } from 'vitest'
import { applyRoom, deletePlayer, upsertPlayer } from '@/lib/room-state'
import type { PlayerRow, RoomRow } from '@/server/store'

const room = (version: number) => ({ id: 'r', version }) as RoomRow
const player = (id: string, room_id = 'r') => ({ id, room_id }) as PlayerRow

describe('applyRoom', () => {
  it('sets prevRoom on a newer version', () => {
    const s = applyRoom<{ room: RoomRow | null; prevRoom: RoomRow | null }>({ room: room(1), prevRoom: null }, room(2))
    expect(s.room?.version).toBe(2)
    expect(s.prevRoom?.version).toBe(1)
  })
  it('ignores stale and duplicate versions', () => {
    const s0 = { room: room(2), prevRoom: room(1) }
    expect(applyRoom(s0, room(2))).toBe(s0)
    expect(applyRoom(s0, room(1))).toBe(s0)
  })
  it('accepts the first room', () => {
    expect(applyRoom({ room: null, prevRoom: null }, room(1)).prevRoom).toBeNull()
  })
})

describe('players', () => {
  it('upserts', () => {
    expect(upsertPlayer([player('a')], player('a'))).toHaveLength(1)
    expect(upsertPlayer([player('a')], player('b'))).toHaveLength(2)
  })
  it('deletes by id alone (Realtime sends only the primary key in old)', () => {
    const ps = [player('a'), player('b')]
    expect(deletePlayer(ps, { id: 'a' })).toEqual([player('b')])
  })
  it('ignores unknown or missing ids', () => {
    const ps = [player('a')]
    expect(deletePlayer(ps, { id: 'zzz' })).toBe(ps)
    expect(deletePlayer(ps, {})).toBe(ps)
  })
})
