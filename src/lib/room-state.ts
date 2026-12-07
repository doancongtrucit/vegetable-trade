import type { PlayerRow, RoomRow } from '@/server/store'

export interface RoomSlice {
  room: RoomRow | null
  prevRoom: RoomRow | null
}

/** Accept a room snapshot only if strictly newer; stale/duplicate ones keep prevRoom intact. */
export function applyRoom<S extends RoomSlice>(s: S, next: RoomRow): S {
  if (s.room && next.version <= s.room.version) return s
  return { ...s, prevRoom: s.room, room: next }
}

/** Upsert a player (INSERT/UPDATE). */
export function upsertPlayer(players: PlayerRow[], row: PlayerRow): PlayerRow[] {
  return [...players.filter((p) => p.id !== row.id), row]
}

/**
 * Remove a player on DELETE. With RLS on, Realtime sends only the primary key in `old`, so
 * match by id alone (UUIDs: an id from another room is simply not in the list).
 */
export function deletePlayer(players: PlayerRow[], old: Partial<PlayerRow>): PlayerRow[] {
  if (!old.id || !players.some((p) => p.id === old.id)) return players
  return players.filter((p) => p.id !== old.id)
}
