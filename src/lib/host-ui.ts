import { priceLevels } from '@/game/engine'
import type { VegId } from '@/game/vegetables'
import type { HostAction } from '@/server/room-service'
import type { RoomRow } from '@/server/store'
import { stepsTo } from './increment-pad'

/** Mirrors the server limits in room-service.ts (not importable on the client). */
export const MAX_NAME = 20
export const MAX_CARD_COUNT = 45
/** Soft cap: more players only shows a warning. */
export const SOFT_MAX_PLAYERS = 6

export const MSG_STALE = 'Giá vừa được cập nhật, kiểm tra lại'
export const MSG_NOTHING_TO_UNDO = 'Không còn gì để hoàn tác'
export const MSG_LOST_HOST = 'Bạn đã mất quyền Host'

/** What dropping a vegetable on a price row does. */
export type DragMove =
  /** Playing: set this vegetable's +1 steps for the round; sent with "Xác nhận vòng". */
  | { kind: 'stage'; id: VegId; steps: number }
  /** Finished: an immediate manual (undoable) price edit. */
  | { kind: 'action'; action: HostAction }
  /**
   * Playing: no number of +1 steps reaches the row (below the crash price, or lower than
   * now during a tornado round).
   */
  | { kind: 'unreachable' }

/**
 * Drag & drop on the price track. While playing it stages the round (prices only rise, so a
 * lower row means crashing first); after the game it is a manual edit. Null when nothing
 * changes, and in setup (every game starts at price 0).
 */
export function moveVegAction(
  room: Pick<RoomRow, 'status' | 'prices' | 'crash_to' | 'market_mode'>,
  id: VegId,
  level: number,
  tornado = false,
): DragMove | null {
  if (room.status === 'setup') return null
  if (!priceLevels(room.market_mode).includes(level)) return null
  if (room.status === 'playing') {
    const rules = { market: room.market_mode, tornado }
    const steps = stepsTo(room.prices[id], level, room.crash_to, rules)
    return steps === null ? { kind: 'unreachable' } : { kind: 'stage', id, steps }
  }
  if (room.prices[id] === level) return null
  return { kind: 'action', action: { type: 'manual', prices: { ...room.prices, [id]: level } } }
}

/** Stepper arithmetic clamped to [min, max]. */
export const stepValue = (value: number, delta: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value + delta))

/** api.ts throws Error(code); anything else is UNKNOWN. */
export const errorCode = (e: unknown): string =>
  e instanceof Error && e.message ? e.message : 'UNKNOWN'

export function hostErrorMessage(code: string): string {
  switch (code) {
    case 'CONFLICT':
    case 'WRONG_STATUS':
      return MSG_STALE
    case 'NOTHING_TO_UNDO':
      return MSG_NOTHING_TO_UNDO
    case 'FORBIDDEN':
      return MSG_LOST_HOST
    case 'BAD_REQUEST':
      return 'Dữ liệu không hợp lệ'
    case 'NOT_FOUND':
      return 'Không tìm thấy, kiểm tra lại'
    default:
      return 'Có lỗi kết nối, thử lại'
  }
}
