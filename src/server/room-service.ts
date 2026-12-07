import {
  MAX_ROUNDS,
  MIN_ROUNDS,
  TOTAL_ROUNDS,
  applyIncrements,
  isValidIncrements,
  isValidPrices,
  type CrashTo,
} from '@/game/engine'
import { popRound, pushRound, replaceLast } from '@/game/history'
import { VEG_IDS, zeroRecord, type VegRecord } from '@/game/vegetables'
import { GameError } from './errors'
import type { PlayerRow, RoomRow, RoomStatus, RoomStore } from './store'
import { hash, newPin, newRoomCode, newToken } from './tokens'

export type HostAction =
  /**
   * Every game starts at price 0; the host picks the rounds, the first-player order and
   * whether the "Biến động thị trường" track (no 4) is used.
   */
  | { type: 'start'; totalRounds: number; turnOrder: string[]; marketMode?: boolean }
  /** `tornado`: a "Lốc xoáy" card was played this round, so nothing crashes. */
  | { type: 'confirmRound'; increments: VegRecord; expectedVersion: number; tornado?: boolean }
  /**
   * `expectedVersion` (optional for older clients): the room the host was looking at. A
   * double tap, or a tap while the board lags behind, must not undo/overwrite a newer state.
   */
  | { type: 'manual'; prices: VegRecord; expectedVersion?: number }
  | { type: 'undo'; expectedVersion?: number }
  | { type: 'setCrashTo'; value: CrashTo }
  | { type: 'newGame' }
  | { type: 'addPlayer'; name: string }
  | { type: 'updatePlayer'; playerId: string; name?: string; counts?: VegRecord }
  | { type: 'deletePlayer'; playerId: string }

const MAX_COUNT = 45
const MAX_NAME = 20

function pick(rec: VegRecord): VegRecord {
  const out = zeroRecord()
  for (const id of VEG_IDS) out[id] = rec[id]
  return out
}

function checkPrices(x: unknown, market: boolean): VegRecord {
  if (!isValidPrices(x, market)) throw new GameError('BAD_REQUEST', 'invalid prices')
  return pick(x)
}

function checkIncrements(x: unknown): VegRecord {
  if (!isValidIncrements(x)) throw new GameError('BAD_REQUEST', 'invalid increments')
  return pick(x)
}

function checkCounts(x: unknown): VegRecord {
  const rec = x as Record<string, unknown> | null
  const ok =
    typeof rec === 'object' &&
    rec !== null &&
    VEG_IDS.every((id) => {
      const v = rec[id]
      return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= MAX_COUNT
    })
  if (!ok) throw new GameError('BAD_REQUEST', 'invalid counts')
  return pick(x as VegRecord)
}

function checkTotalRounds(x: unknown): number {
  if (typeof x !== 'number' || !Number.isInteger(x) || x < MIN_ROUNDS || x > MAX_ROUNDS) {
    throw new GameError('BAD_REQUEST', 'invalid number of rounds')
  }
  return x
}

/** Distinct ids of players in this room (may be empty: nobody joined yet). */
async function checkTurnOrder(store: RoomStore, room: RoomRow, x: unknown): Promise<string[]> {
  if (!Array.isArray(x) || x.some((id) => typeof id !== 'string')) {
    throw new GameError('BAD_REQUEST', 'invalid turn order')
  }
  const ids = x as string[]
  const known = new Set((await store.listPlayers(room.id)).map((p) => p.id))
  if (new Set(ids).size !== ids.length || ids.some((id) => !known.has(id))) {
    throw new GameError('BAD_REQUEST', 'invalid turn order')
  }
  return ids
}

function checkName(x: unknown): string {
  const name = typeof x === 'string' ? x.trim() : ''
  if (name.length < 1 || name.length > MAX_NAME) throw new GameError('BAD_REQUEST', 'invalid name')
  return name
}

async function getRoom(store: RoomStore, code: string): Promise<RoomRow> {
  const room = await store.getRoomByCode(code)
  if (!room) throw new GameError('NOT_FOUND', 'room not found')
  return room
}

function requireStatus(room: RoomRow, ...allowed: RoomStatus[]): void {
  if (!allowed.includes(room.status)) throw new GameError('WRONG_STATUS')
}

async function writeRoom(
  store: RoomStore,
  room: RoomRow,
  patch: Parameters<RoomStore['updateRoom']>[2],
  expectedVersion: number = room.version,
): Promise<RoomRow> {
  // Only a confirmed round records crashes; every other write clears them.
  const full = { last_crashes: null, ...patch }
  if (!(await store.updateRoom(room.id, expectedVersion, full))) throw new GameError('CONFLICT')
  return { ...room, ...full, version: expectedVersion + 1 }
}

type RoomPatch = Parameters<RoomStore['updateRoom']>[2]

function requireVersion(room: RoomRow, expected: number | undefined) {
  if (expected !== undefined && expected !== room.version) throw new GameError('CONFLICT')
}

async function writeRoomWithEvent(
  store: RoomStore,
  room: RoomRow,
  patch: RoomPatch,
  event: Parameters<RoomStore['updateRoomWithEvent']>[3],
  expectedVersion: number = room.version,
): Promise<RoomRow> {
  const full = { last_crashes: null, ...patch }
  if (!(await store.updateRoomWithEvent(room.id, expectedVersion, full, event))) {
    throw new GameError('CONFLICT')
  }
  return { ...room, ...full, version: expectedVersion + 1 }
}

/** Rooms nobody has touched for this long are deleted (when a new room is created). */
export const ROOM_IDLE_DAYS = 7

export async function createRoom(
  store: RoomStore,
): Promise<{ room: RoomRow; hostToken: string; pin: string }> {
  // Housekeeping instead of a cron job: old rooms (and their players' names) do not pile up.
  const cutoff = new Date(Date.now() - ROOM_IDLE_DAYS * 24 * 60 * 60 * 1000).toISOString()
  // Runs alongside the code lookup; a failure never blocks a new game.
  const cleanup = store.deleteRoomsIdleSince(cutoff).catch(() => {})
  const hostToken = newToken()
  const pin = newPin()
  let code: string | null = null
  for (let i = 0; i < 20 && code === null; i++) {
    const candidate = newRoomCode()
    if (!(await store.getRoomByCode(candidate))) code = candidate
  }
  await cleanup
  if (code === null) throw new GameError('CONFLICT', 'no free room code')
  const room = await store.createRoom(
    {
      code,
      status: 'setup',
      round: 0,
      prices: zeroRecord(),
      crash_to: 0,
      last_crashes: null,
      history: [],
      total_rounds: TOTAL_ROUNDS,
      turn_order: [],
      market_mode: false,
    },
    { host_token_hash: hash(hostToken), pin_hash: hash(pin) },
  )
  return { room, hostToken, pin }
}

export async function claimHost(
  store: RoomStore,
  code: string,
  pin: string,
): Promise<{ hostToken: string }> {
  const room = await getRoom(store, code)
  const secrets = await store.getSecrets(room.id)
  if (typeof pin !== 'string' || hash(pin) !== secrets.pin_hash) throw new GameError('FORBIDDEN')
  const hostToken = newToken()
  await store.setHostTokenHash(room.id, hash(hostToken))
  return { hostToken }
}

async function ownPlayer(store: RoomStore, room: RoomRow, playerId: string): Promise<PlayerRow> {
  const player = (await store.listPlayers(room.id)).find((p) => p.id === playerId)
  if (!player) throw new GameError('NOT_FOUND', 'player not found')
  return player
}

export async function hostAction(
  store: RoomStore,
  code: string,
  hostToken: string,
  action: HostAction,
): Promise<RoomRow> {
  const room = await getRoom(store, code)
  const secrets = await store.getSecrets(room.id)
  if (typeof hostToken !== 'string' || hash(hostToken) !== secrets.host_token_hash) {
    throw new GameError('FORBIDDEN')
  }

  switch (action.type) {
    case 'start': {
      requireStatus(room, 'setup')
      const total_rounds = checkTotalRounds(action.totalRounds)
      const turn_order = await checkTurnOrder(store, room, action.turnOrder)
      if (action.marketMode !== undefined && typeof action.marketMode !== 'boolean') {
        throw new GameError('BAD_REQUEST', 'invalid market mode')
      }
      const prices = zeroRecord()
      return writeRoom(store, room, {
        status: 'playing',
        round: 0,
        prices,
        history: [prices],
        total_rounds,
        turn_order,
        market_mode: action.marketMode === true,
      })
    }
    case 'confirmRound': {
      requireStatus(room, 'playing')
      const increments = checkIncrements(action.increments)
      if (action.expectedVersion !== room.version) throw new GameError('CONFLICT')
      const { prices, crashes } = applyIncrements(room.prices, increments, room.crash_to, {
        market: room.market_mode,
        tornado: action.tornado === true,
      })
      const round = room.round + 1
      return writeRoomWithEvent(
        store,
        room,
        {
          prices,
          round,
          status: round >= room.total_rounds ? 'finished' : 'playing',
          last_crashes: crashes,
          history: pushRound(room.history ?? [], room.prices, prices),
        },
        { kind: 'round', before: room.prices, after: prices, increments, crashes },
        action.expectedVersion,
      )
    }
    case 'manual': {
      requireStatus(room, 'playing', 'finished')
      requireVersion(room, action.expectedVersion)
      const prices = checkPrices(action.prices, room.market_mode)
      const history = replaceLast(room.history ?? [], prices)
      return writeRoomWithEvent(store, room, { prices, history }, {
        kind: 'manual',
        before: room.prices,
        after: prices,
        increments: null,
        crashes: null,
      })
    }
    case 'undo': {
      requireVersion(room, action.expectedVersion)
      const event = await store.lastActiveEvent(room.id)
      if (!event) throw new GameError('NOTHING_TO_UNDO')
      const patch =
        event.kind === 'round'
          ? {
              prices: event.before,
              round: room.round - 1,
              status: 'playing' as const,
              last_crashes: null,
              history: popRound(room.history ?? []),
            }
          : {
              prices: event.before,
              last_crashes: null,
              history: replaceLast(room.history ?? [], event.before),
            }
      if (!(await store.updateRoomAndMarkUndone(room.id, room.version, patch, event.id))) {
        throw new GameError('CONFLICT')
      }
      return { ...room, ...patch, version: room.version + 1 }
    }
    case 'setCrashTo':
      if (action.value !== 0 && action.value !== 1) throw new GameError('BAD_REQUEST')
      return writeRoom(store, room, { crash_to: action.value })
    case 'newGame': {
      // Every vegetable starts the new game at the floor price.
      const prices = zeroRecord()
      if (!(await store.newGame(room.id, room.version, prices))) throw new GameError('CONFLICT')
      return {
        ...room,
        status: 'setup',
        round: 0,
        prices,
        last_crashes: null,
        history: [],
        turn_order: [],
        version: room.version + 1,
      }
    }
    case 'addPlayer':
      await store.insertPlayer(room.id, checkName(action.name), null)
      return room
    case 'updatePlayer': {
      await ownPlayer(store, room, action.playerId)
      const patch: { name?: string; counts?: VegRecord } = {}
      if (action.name !== undefined) patch.name = checkName(action.name)
      if (action.counts !== undefined) patch.counts = checkCounts(action.counts)
      if (patch.name === undefined && patch.counts === undefined) {
        throw new GameError('BAD_REQUEST', 'empty patch')
      }
      await store.updatePlayer(action.playerId, patch)
      return room
    }
    case 'deletePlayer':
      await ownPlayer(store, room, action.playerId)
      await store.deletePlayer(action.playerId)
      return room
    default:
      throw new GameError('BAD_REQUEST', 'unknown action')
  }
}

export async function joinAsPlayer(
  store: RoomStore,
  code: string,
  name: string,
): Promise<{ player: PlayerRow; playerToken: string }> {
  const room = await getRoom(store, code)
  const clean = checkName(name)
  const playerToken = newToken()
  const player = await store.insertPlayer(room.id, clean, hash(playerToken))
  return { player, playerToken }
}

export async function updateOwnPlayer(
  store: RoomStore,
  code: string,
  playerId: string,
  playerToken: string,
  patch: { name?: string; counts?: VegRecord },
): Promise<PlayerRow> {
  // Every counts save comes through here (debounced): fetch independent rows in parallel.
  const [room, stored] = await Promise.all([
    getRoom(store, code),
    // a malformed id must still end as NOT_FOUND below, not as a database error
    store.getPlayerTokenHash(playerId).catch(() => null),
  ])
  const player = await ownPlayer(store, room, playerId)
  if (!stored || typeof playerToken !== 'string' || hash(playerToken) !== stored) {
    throw new GameError('FORBIDDEN')
  }
  const clean: { name?: string; counts?: VegRecord } = {}
  if (patch.name !== undefined) clean.name = checkName(patch.name)
  if (patch.counts !== undefined) clean.counts = checkCounts(patch.counts)
  if (clean.name === undefined && clean.counts === undefined) {
    throw new GameError('BAD_REQUEST', 'empty patch')
  }
  return store.updatePlayer(player.id, clean)
}
