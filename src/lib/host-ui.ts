import { MAX_PRICE } from '@/game/engine'
import type { VegId } from '@/game/vegetables'
import type { HostAction } from '@/server/room-service'
import type { RoomRow } from '@/server/store'

/** Mirrors the server limits in room-service.ts (not importable on the client). */
export const MAX_NAME = 20
export const MAX_CARD_COUNT = 45
/** Soft cap: more players only shows a warning. */
export const SOFT_MAX_PLAYERS = 6

export const MSG_STALE = 'Giá vừa được cập nhật, kiểm tra lại'
export const MSG_NOTHING_TO_UNDO = 'Không còn gì để hoàn tác'
export const MSG_LOST_HOST = 'Bạn đã mất quyền Host'

/**
 * Drag & drop on the price track: a manual (undoable) price edit during or after the game.
 * Null when nothing changes, and in setup (every game starts at price 0).
 */
export function moveVegAction(
  room: Pick<RoomRow, 'status' | 'prices'>,
  id: VegId,
  level: number,
): HostAction | null {
  if (room.status === 'setup') return null
  if (!Number.isInteger(level) || level < 0 || level > MAX_PRICE) return null
  if (room.prices[id] === level) return null
  return { type: 'manual', prices: { ...room.prices, [id]: level } }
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
