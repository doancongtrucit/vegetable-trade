import {
  MAX_ROUNDS,
  MIN_ROUNDS,
  applyIncrements,
  isValidIncrements,
  isValidPrices,
} from '@/game/engine'
import { popRound, pushRound, replaceLast } from '@/game/history'
import { zeroRecord, type VegRecord } from '@/game/vegetables'
import type { HostAction } from '@/server/room-service'
import type { PlayerRow, RoomRow } from '@/server/store'

/**
 * Dev-only in-memory stand-in for the host API (mirrors room-service rules with the same
 * engine) so /dev/board?host=1 works without Supabase. Throws Error(code) like api.ts.
 */
export interface FakeRoomState {
  room: RoomRow
  prevRoom: RoomRow | null
  players: PlayerRow[]
  /** Undo stack of price-changing events. */
  undoStack: { kind: 'round' | 'manual'; before: VegRecord }[]
  /** False once "someone claimed host elsewhere" is simulated. */
  hostValid: boolean
  seq: number
}

const fail = (code: string): never => {
  throw new Error(code)
}

function need(room: RoomRow, ...allowed: RoomRow['status'][]) {
  if (!allowed.includes(room.status)) fail('WRONG_STATUS')
}

function checkName(name: unknown): string {
  const n = typeof name === 'string' ? name.trim() : ''
  return n.length >= 1 && n.length <= 20 ? n : fail('BAD_REQUEST')
}

function bump(s: FakeRoomState, patch: Partial<RoomRow>): FakeRoomState {
  // like room-service: only a confirmed round records crashes
  const room = { ...s.room, last_crashes: null, ...patch, version: s.room.version + 1 }
  return { ...s, prevRoom: s.room, room }
}

function findPlayer(s: FakeRoomState, id: string): PlayerRow {
  return s.players.find((p) => p.id === id) ?? fail('NOT_FOUND')
}

export function fakeHostAction(
  s: FakeRoomState,
  action: HostAction,
): FakeRoomState {
  if (!s.hostValid) fail('FORBIDDEN')
  const { room } = s
  switch (action.type) {
    case 'start': {
      need(room, 'setup')
      const { totalRounds, turnOrder } = action
      if (!Number.isInteger(totalRounds) || totalRounds < MIN_ROUNDS || totalRounds > MAX_ROUNDS) {
        fail('BAD_REQUEST')
      }
      const known = new Set(s.players.map((p) => p.id))
      if (new Set(turnOrder).size !== turnOrder.length || turnOrder.some((id) => !known.has(id))) {
        fail('BAD_REQUEST')
      }
      const prices = zeroRecord()
      return bump(s, {
        status: 'playing',
        round: 0,
        prices,
        history: [prices],
        total_rounds: totalRounds,
        turn_order: [...turnOrder],
        market_mode: action.marketMode === true,
      })
    }
    case 'confirmRound': {
      need(room, 'playing')
      if (!isValidIncrements(action.increments)) fail('BAD_REQUEST')
      if (action.expectedVersion !== room.version) fail('CONFLICT')
      const { prices, crashes } = applyIncrements(room.prices, action.increments, room.crash_to, {
        market: room.market_mode,
        tornado: action.tornado === true,
      })
      const round = room.round + 1
      const status = round >= room.total_rounds ? 'finished' : 'playing'
      const history = pushRound(room.history, room.prices, prices)
      const next = bump(s, { prices, round, status, last_crashes: crashes, history })
      return { ...next, undoStack: [...s.undoStack, { kind: 'round', before: room.prices }] }
    }
    case 'manual': {
      need(room, 'playing', 'finished')
      if (!isValidPrices(action.prices, room.market_mode)) fail('BAD_REQUEST')
      const next = bump(s, {
        prices: action.prices,
        history: replaceLast(room.history, action.prices),
      })
      return { ...next, undoStack: [...s.undoStack, { kind: 'manual', before: room.prices }] }
    }
    case 'undo': {
      const last = s.undoStack.at(-1) ?? fail('NOTHING_TO_UNDO')
      const patch: Partial<RoomRow> =
        last.kind === 'round'
          ? {
              prices: last.before,
              round: room.round - 1,
              status: 'playing',
              history: popRound(room.history),
            }
          : { prices: last.before, history: replaceLast(room.history, last.before) }
      return { ...bump(s, patch), undoStack: s.undoStack.slice(0, -1) }
    }
    case 'setCrashTo':
      return bump(s, { crash_to: action.value })
    case 'newGame':
      return {
        ...bump(s, { status: 'setup', round: 0, prices: zeroRecord(), history: [], turn_order: [] }),
        undoStack: [],
        players: s.players.map((p) => ({ ...p, counts: zeroRecord() })),
      }
    case 'addPlayer': {
      const seq = s.seq + 1
      const p: PlayerRow = {
        id: `fake-${seq}`,
        room_id: room.id,
        name: checkName(action.name),
        counts: zeroRecord(),
        updated_at: new Date().toISOString(),
      }
      return { ...s, seq, players: [...s.players, p] }
    }
    case 'updatePlayer': {
      findPlayer(s, action.playerId)
      const patch: Partial<PlayerRow> = {}
      if (action.name !== undefined) patch.name = checkName(action.name)
      if (action.counts !== undefined) patch.counts = action.counts
      const updated_at = new Date().toISOString()
      return {
        ...s,
        players: s.players.map((p) => (p.id === action.playerId ? { ...p, ...patch, updated_at } : p)),
      }
    }
    case 'deletePlayer':
      findPlayer(s, action.playerId)
      return { ...s, players: s.players.filter((p) => p.id !== action.playerId) }
    default:
      return fail('BAD_REQUEST')
  }
}
