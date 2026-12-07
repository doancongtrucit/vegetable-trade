import { randomUUID } from 'node:crypto'
import { zeroRecord, type VegRecord } from '@/game/vegetables'
import type { EventRow, PlayerRow, RoomPatch, RoomRow, RoomSecrets, RoomStore } from './store'

const now = () => new Date().toISOString()

/** Simple in-memory RoomStore for tests and local development. */
export class MemoryStore implements RoomStore {
  private rooms = new Map<string, RoomRow>()
  private secrets = new Map<string, RoomSecrets>()
  private events: EventRow[] = []
  private players = new Map<string, PlayerRow>()
  private playerTokens = new Map<string, string | null>()
  private seq = 0

  async createRoom(
    room: Omit<RoomRow, 'id' | 'version' | 'updated_at'>,
    secrets: Omit<RoomSecrets, 'room_id'>,
  ): Promise<RoomRow> {
    const row: RoomRow = { ...room, id: randomUUID(), version: 1, updated_at: now() }
    this.rooms.set(row.id, row)
    this.secrets.set(row.id, { ...secrets, room_id: row.id })
    return { ...row }
  }

  async deleteRoomsIdleSince(cutoff: string): Promise<void> {
    const limit = Date.parse(cutoff)
    for (const r of [...this.rooms.values()]) {
      if (Date.parse(r.updated_at) >= limit) continue
      this.rooms.delete(r.id)
      this.secrets.delete(r.id)
      this.events = this.events.filter((e) => e.room_id !== r.id)
      for (const p of [...this.players.values()]) {
        if (p.room_id !== r.id) continue
        this.players.delete(p.id)
        this.playerTokens.delete(p.id)
      }
    }
  }

  async getRoomByCode(code: string): Promise<RoomRow | null> {
    for (const r of this.rooms.values()) if (r.code === code) return { ...r }
    return null
  }

  async getSecrets(roomId: string): Promise<RoomSecrets> {
    const s = this.secrets.get(roomId)
    if (!s) throw new Error(`no secrets for room ${roomId}`)
    return { ...s }
  }

  async setHostTokenHash(roomId: string, hash: string): Promise<void> {
    const s = this.secrets.get(roomId)
    if (s) s.host_token_hash = hash
  }

  async updateRoom(
    roomId: string,
    expectedVersion: number,
    patch: RoomPatch,
  ): Promise<boolean> {
    const r = this.rooms.get(roomId)
    if (!r || r.version !== expectedVersion) return false
    Object.assign(r, patch, { version: r.version + 1, updated_at: now() })
    return true
  }

  // Methods are synchronous inside, so each is naturally atomic.
  async updateRoomWithEvent(
    roomId: string,
    expectedVersion: number,
    patch: RoomPatch,
    event: Omit<EventRow, 'id' | 'seq' | 'created_at' | 'undone' | 'room_id'>,
  ): Promise<EventRow | null> {
    if (!(await this.updateRoom(roomId, expectedVersion, patch))) return null
    const row: EventRow = {
      ...event,
      room_id: roomId,
      id: randomUUID(),
      seq: ++this.seq,
      undone: false,
      created_at: now(),
    }
    this.events.push(row)
    return { ...row }
  }

  async updateRoomAndMarkUndone(
    roomId: string,
    expectedVersion: number,
    patch: RoomPatch,
    eventId: string,
  ): Promise<boolean> {
    const e = this.events.find((x) => x.id === eventId && x.room_id === roomId)
    if (!e) return false
    if (!(await this.updateRoom(roomId, expectedVersion, patch))) return false
    e.undone = true
    return true
  }

  async lastActiveEvent(roomId: string): Promise<EventRow | null> {
    for (let i = this.events.length - 1; i >= 0; i--) {
      const e = this.events[i]
      if (e.room_id === roomId && !e.undone) return { ...e }
    }
    return null
  }

  async newGame(roomId: string, expectedVersion: number, prices: VegRecord): Promise<boolean> {
    const patch = {
      status: 'setup' as const,
      round: 0,
      prices: { ...prices },
      last_crashes: null,
      history: [],
      turn_order: [],
    }
    if (!(await this.updateRoom(roomId, expectedVersion, patch))) return false
    this.events = this.events.filter((e) => e.room_id !== roomId)
    for (const p of this.players.values()) {
      if (p.room_id === roomId) {
        p.counts = zeroRecord()
        p.updated_at = now()
      }
    }
    return true
  }

  async listPlayers(roomId: string): Promise<PlayerRow[]> {
    return [...this.players.values()]
      .filter((p) => p.room_id === roomId)
      .map((p) => ({ ...p }))
  }

  async insertPlayer(roomId: string, name: string, tokenHash: string | null): Promise<PlayerRow> {
    const row: PlayerRow = {
      id: randomUUID(),
      room_id: roomId,
      name,
      counts: zeroRecord(),
      updated_at: now(),
    }
    this.players.set(row.id, row)
    this.playerTokens.set(row.id, tokenHash)
    return { ...row }
  }

  async getPlayerTokenHash(playerId: string): Promise<string | null> {
    return this.playerTokens.get(playerId) ?? null
  }

  async updatePlayer(
    playerId: string,
    patch: Partial<Pick<PlayerRow, 'name' | 'counts'>>,
  ): Promise<PlayerRow> {
    const p = this.players.get(playerId)
    if (!p) throw new Error(`no player ${playerId}`)
    Object.assign(p, patch, { updated_at: now() })
    return { ...p }
  }

  async deletePlayer(playerId: string): Promise<void> {
    this.players.delete(playerId)
    this.playerTokens.delete(playerId)
  }
}
