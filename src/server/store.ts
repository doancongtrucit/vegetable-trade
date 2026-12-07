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
  /** Crashes of the round that produced this state; null after any other write. */
  last_crashes: VegRecord | null
  /** Prices at the start and after each round (see game/history.ts); [] during setup. */
  history: VegRecord[]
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
    patch: Partial<
      Pick<RoomRow, 'status' | 'round' | 'prices' | 'crash_to' | 'last_crashes' | 'history'>
    >,
  ): Promise<boolean>
  /** Atomic: version-checked room write + event append. Returns null on version mismatch (nothing written). */
  updateRoomWithEvent(
    roomId: string,
    expectedVersion: number,
    patch: Partial<
      Pick<RoomRow, 'status' | 'round' | 'prices' | 'crash_to' | 'last_crashes' | 'history'>
    >,
    event: Omit<EventRow, 'id' | 'seq' | 'created_at' | 'undone' | 'room_id'>,
  ): Promise<EventRow | null>
  /** Atomic: version-checked room write + mark event undone. False on version mismatch (nothing written). */
  updateRoomAndMarkUndone(
    roomId: string,
    expectedVersion: number,
    patch: Partial<
      Pick<RoomRow, 'status' | 'round' | 'prices' | 'crash_to' | 'last_crashes' | 'history'>
    >,
    eventId: string,
  ): Promise<boolean>
  lastActiveEvent(roomId: string): Promise<EventRow | null>
  /**
   * Atomic new game: version-checked reset to setup / round 0 / `prices` (last_crashes null, history []),
   * delete the room's events and zero every player's counts. False on version mismatch.
   */
  newGame(roomId: string, expectedVersion: number, prices: VegRecord): Promise<boolean>
  listPlayers(roomId: string): Promise<PlayerRow[]>
  insertPlayer(roomId: string, name: string, tokenHash: string | null): Promise<PlayerRow>
  getPlayerTokenHash(playerId: string): Promise<string | null>
  updatePlayer(
    playerId: string,
    patch: Partial<Pick<PlayerRow, 'name' | 'counts'>>,
  ): Promise<PlayerRow>
  deletePlayer(playerId: string): Promise<void>
}
