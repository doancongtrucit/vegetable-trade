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

/** Remove a player on DELETE; the event is unfiltered so match by old.room_id. */
export function deletePlayer(
  players: PlayerRow[],
  old: Partial<PlayerRow>,
  roomId: string,
): PlayerRow[] {
  if (old.room_id !== roomId) return players
  return players.filter((p) => p.id !== old.id)
}
