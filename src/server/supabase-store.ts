import type { SupabaseClient } from '@supabase/supabase-js'
import { zeroRecord, type VegRecord } from '@/game/vegetables'
import { GameError } from './errors'
import type { EventRow, PlayerRow, RoomRow, RoomSecrets, RoomStore } from './store'

type RoomPatch = Partial<Pick<RoomRow, 'status' | 'round' | 'prices' | 'crash_to' | 'last_crashes'>>

const ROOM_COLS =
  'id, code, status, round, prices, crash_to, last_crashes, history, total_rounds, turn_order, market_mode, version, updated_at'
const PLAYER_COLS = 'id, room_id, name, counts, updated_at'

function fail(op: string, error: { message: string }): never {
  throw new Error(`supabase ${op}: ${error.message}`)
}

export class SupabaseStore implements RoomStore {
  constructor(private db: SupabaseClient) {}

  async createRoom(
    room: Omit<RoomRow, 'id' | 'version' | 'updated_at'>,
    secrets: Omit<RoomSecrets, 'room_id'>,
  ): Promise<RoomRow> {
    const { data, error } = await this.db.from('rooms').insert(room).select(ROOM_COLS).single()
    if (error) {
      if (error.code === '23505') throw new GameError('CONFLICT', 'room code taken')
      fail('createRoom', error)
    }
    const row = data as RoomRow
    const { error: sErr } = await this.db
      .from('room_secrets')
      .insert({ room_id: row.id, ...secrets })
    if (sErr) {
      await this.db.from('rooms').delete().eq('id', row.id)
      fail('createRoom secrets', sErr)
    }
    return row
  }

  async deleteRoomsIdleSince(cutoff: string): Promise<void> {
    // players, events and secrets go with their room (on delete cascade)
    const { error } = await this.db.from('rooms').delete().lt('updated_at', cutoff)
    if (error) fail('deleteRoomsIdleSince', error)
  }

  async getRoomByCode(code: string): Promise<RoomRow | null> {
    const { data, error } = await this.db
      .from('rooms')
      .select(ROOM_COLS)
      .eq('code', code)
      .maybeSingle()
    if (error) fail('getRoomByCode', error)
    return (data as RoomRow | null) ?? null
  }

  async getSecrets(roomId: string): Promise<RoomSecrets> {
    const { data, error } = await this.db
      .from('room_secrets')
      .select('room_id, host_token_hash, pin_hash')
      .eq('room_id', roomId)
      .single()
    if (error) fail('getSecrets', error)
    return data as RoomSecrets
  }

  async setHostTokenHash(roomId: string, hash: string): Promise<void> {
    const { error } = await this.db
      .from('room_secrets')
      .update({ host_token_hash: hash })
      .eq('room_id', roomId)
    if (error) fail('setHostTokenHash', error)
  }

  async updateRoom(roomId: string, expectedVersion: number, patch: RoomPatch): Promise<boolean> {
    const { data, error } = await this.db
      .from('rooms')
      .update({ ...patch, version: expectedVersion + 1 })
      .eq('id', roomId)
      .eq('version', expectedVersion)
      .select('id')
    if (error) fail('updateRoom', error)
    return data.length === 1
  }

  async updateRoomWithEvent(
    roomId: string,
    expectedVersion: number,
    patch: RoomPatch,
    event: Omit<EventRow, 'id' | 'seq' | 'created_at' | 'undone' | 'room_id'>,
  ): Promise<EventRow | null> {
    const { data, error } = await this.db.rpc('room_update_with_event', {
      p_room_id: roomId,
      p_expected_version: expectedVersion,
      p_patch: patch,
      p_event: event,
    })
    if (error) fail('updateRoomWithEvent', error)
    const rows = data as EventRow[]
    return rows.length > 0 ? rows[0] : null
  }

  async updateRoomAndMarkUndone(
    roomId: string,
    expectedVersion: number,
    patch: RoomPatch,
    eventId: string,
  ): Promise<boolean> {
    const { data, error } = await this.db.rpc('room_update_and_mark_undone', {
      p_room_id: roomId,
      p_expected_version: expectedVersion,
      p_patch: patch,
      p_event_id: eventId,
    })
    if (error) fail('updateRoomAndMarkUndone', error)
    return data === true
  }

  async lastActiveEvent(roomId: string): Promise<EventRow | null> {
    const { data, error } = await this.db
      .from('room_events')
      .select('*')
      .eq('room_id', roomId)
      .eq('undone', false)
      .order('seq', { ascending: false })
      .limit(1)
    if (error) fail('lastActiveEvent', error)
    return (data[0] as EventRow | undefined) ?? null
  }

  async newGame(roomId: string, expectedVersion: number, prices: VegRecord): Promise<boolean> {
    const { data, error } = await this.db.rpc('room_new_game', {
      p_room_id: roomId,
      p_expected_version: expectedVersion,
      p_prices: prices,
    })
    if (error) fail('newGame', error)
    return data === true
  }

  async listPlayers(roomId: string): Promise<PlayerRow[]> {
    const { data, error } = await this.db
      .from('players')
      .select(PLAYER_COLS)
      .eq('room_id', roomId)
    if (error) fail('listPlayers', error)
    return data as PlayerRow[]
  }

  async insertPlayer(roomId: string, name: string, tokenHash: string | null): Promise<PlayerRow> {
    const { data, error } = await this.db
      .from('players')
      .insert({ room_id: roomId, name, counts: zeroRecord() })
      .select(PLAYER_COLS)
      .single()
    if (error) fail('insertPlayer', error)
    const row = data as PlayerRow
    if (tokenHash) {
      const { error: sErr } = await this.db
        .from('player_secrets')
        .insert({ player_id: row.id, token_hash: tokenHash })
      if (sErr) {
        await this.db.from('players').delete().eq('id', row.id)
        fail('insertPlayer secrets', sErr)
      }
    }
    return row
  }

  async getPlayerTokenHash(playerId: string): Promise<string | null> {
    const { data, error } = await this.db
      .from('player_secrets')
      .select('token_hash')
      .eq('player_id', playerId)
      .maybeSingle()
    if (error) fail('getPlayerTokenHash', error)
    return (data as { token_hash: string } | null)?.token_hash ?? null
  }

  async updatePlayer(
    playerId: string,
    patch: Partial<Pick<PlayerRow, 'name' | 'counts'>>,
  ): Promise<PlayerRow> {
    const { data, error } = await this.db
      .from('players')
      .update(patch)
      .eq('id', playerId)
      .select(PLAYER_COLS)
      .single()
    if (error) fail('updatePlayer', error)
    return data as PlayerRow
  }

  async deletePlayer(playerId: string): Promise<void> {
    const { error } = await this.db.from('players').delete().eq('id', playerId)
    if (error) fail('deletePlayer', error)
  }
}
