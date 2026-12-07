import { MAX_ROUNDS, MIN_ROUNDS } from '@/game/engine'
import type { PlayerRow, RoomRow } from '@/server/store'

/** Suggested number of rounds: one per player, within the allowed range. */
export function defaultRounds(playerCount: number): number {
  return Math.min(MAX_ROUNDS, Math.max(MIN_ROUNDS, playerCount))
}

export interface RoundSlot {
  /** 1-based round number. */
  round: number
  /** Player who goes first in this round (null when nobody is in the turn order). */
  leader: PlayerRow | null
  state: 'done' | 'current' | 'upcoming'
}

type TurnRoom = Pick<RoomRow, 'status' | 'round' | 'total_rounds' | 'turn_order'>

/** Turn-order players that still exist, in order (deleted players drop out). */
export function orderedPlayers(room: TurnRoom, players: PlayerRow[]): PlayerRow[] {
  const byId = new Map(players.map((p) => [p.id, p]))
  return (room.turn_order ?? []).flatMap((id) => byId.get(id) ?? [])
}

/** Every round of the game with its first player; empty before the game starts. */
export function roundSlots(room: TurnRoom, players: PlayerRow[]): RoundSlot[] {
  if (room.status === 'setup') return []
  const order = orderedPlayers(room, players)
  return Array.from({ length: room.total_rounds }, (_, i) => ({
    round: i + 1,
    leader: order.length ? order[i % order.length] : null,
    state:
      room.status === 'finished' || i < room.round
        ? 'done'
        : i === room.round
          ? 'current'
          : 'upcoming',
  }))
}

/** First player of the round being played and of the one after it. */
export function currentTurns(
  room: TurnRoom,
  players: PlayerRow[],
): { current: RoundSlot | null; next: RoundSlot | null } {
  const slots = roundSlots(room, players)
  const i = slots.findIndex((s) => s.state === 'current')
  return { current: slots[i] ?? null, next: i >= 0 ? (slots[i + 1] ?? null) : null }
}

/** Move one player up (-1) or down (+1) in the turn order. */
export function movePlayer(order: string[], id: string, dir: -1 | 1): string[] {
  const i = order.indexOf(id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= order.length) return order
  const next = [...order]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}
