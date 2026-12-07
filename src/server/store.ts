import type { CrashTo } from '@/game/engine'
import type { VegRecord } from '@/game/vegetables'

export type RoomStatus = 'setup' | 'playing' | 'finished'

export interface RoomRow {
  id: string
  code: string
  status: RoomStatus
  round: number
  prices: VegRecord
  crash_to: CrashTo
  version: number
  updated_at: string
}

export interface RoomSecrets {
  room_id: string
  host_token_hash: string
  pin_hash: string
}

export interface EventRow {
  id: string
  room_id: string
  seq: number
  kind: 'round' | 'manual'
  before: VegRecord
  after: VegRecord
  increments: VegRecord | null
  crashes: VegRecord | null
  undone: boolean
  created_at: string
}

export interface PlayerRow {
  id: string
  room_id: string
  name: string
  counts: VegRecord
  updated_at: string
}

export interface RoomStore {
  createRoom(
    room: Omit<RoomRow, 'id' | 'version' | 'updated_at'>,
    secrets: Omit<RoomSecrets, 'room_id'>,
  ): Promise<RoomRow>
  getRoomByCode(code: string): Promise<RoomRow | null>
  getSecrets(roomId: string): Promise<RoomSecrets>
  setHostTokenHash(roomId: string, hash: string): Promise<void>
  /** Writes room only if current version === expectedVersion; bumps version. Returns false on mismatch. */
  updateRoom(
    roomId: string,
    expectedVersion: number,
    patch: Partial<Pick<RoomRow, 'status' | 'round' | 'prices' | 'crash_to'>>,
  ): Promise<boolean>
  /** Atomic: version-checked room write + event append. Returns null on version mismatch (nothing written). */
  updateRoomWithEvent(
    roomId: string,
    expectedVersion: number,
    patch: Partial<Pick<RoomRow, 'status' | 'round' | 'prices' | 'crash_to'>>,
    event: Omit<EventRow, 'id' | 'seq' | 'created_at' | 'undone' | 'room_id'>,
  ): Promise<EventRow | null>
  /** Atomic: version-checked room write + mark event undone. False on version mismatch (nothing written). */
  updateRoomAndMarkUndone(
    roomId: string,
    expectedVersion: number,
    patch: Partial<Pick<RoomRow, 'status' | 'round' | 'prices' | 'crash_to'>>,
    eventId: string,
  ): Promise<boolean>
  lastActiveEvent(roomId: string): Promise<EventRow | null>
  clearEvents(roomId: string): Promise<void>
  listPlayers(roomId: string): Promise<PlayerRow[]>
  insertPlayer(roomId: string, name: string, tokenHash: string | null): Promise<PlayerRow>
  getPlayerTokenHash(playerId: string): Promise<string | null>
  updatePlayer(
    playerId: string,
    patch: Partial<Pick<PlayerRow, 'name' | 'counts'>>,
  ): Promise<PlayerRow>
  deletePlayer(playerId: string): Promise<void>
  resetAllCounts(roomId: string): Promise<void>
}
