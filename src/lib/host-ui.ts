import { priceLevels } from '@/game/engine'
import { texts, type Lang } from '@/i18n/lang'
import type { VegId } from '@/game/vegetables'
import type { HostAction } from '@/server/room-service'
import type { RoomRow } from '@/server/store'
import { stepsTo } from './increment-pad'

/** Mirrors the server limits in room-service.ts (not importable on the client). */
export const MAX_NAME = 20
export const MAX_CARD_COUNT = 45
/** Soft cap: more players only shows a warning. */
export const SOFT_MAX_PLAYERS = 6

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

const ERRORS = texts({
  vi: {
    stale: 'Giá vừa được cập nhật, kiểm tra lại',
    nothingToUndo: 'Không còn gì để hoàn tác',
    lostHost: 'Bạn đã mất quyền Host',
    badRequest: 'Dữ liệu không hợp lệ',
    notFound: 'Không tìm thấy, kiểm tra lại',
    connection: 'Có lỗi kết nối, thử lại',
  },
  en: {
    stale: 'Prices just changed, check again',
    nothingToUndo: 'Nothing left to undo',
    lostHost: 'You are no longer the host',
    badRequest: 'Invalid data',
    notFound: 'Not found, check again',
    connection: 'Connection error, try again',
  },
})

export function hostErrorMessage(code: string, lang: Lang = 'vi'): string {
  const m = ERRORS[lang]
  switch (code) {
    case 'CONFLICT':
    case 'WRONG_STATUS':
      return m.stale
    case 'NOTHING_TO_UNDO':
      return m.nothingToUndo
    case 'FORBIDDEN':
      return m.lostHost
    case 'BAD_REQUEST':
      return m.badRequest
    case 'NOT_FOUND':
      return m.notFound
    default:
      return m.connection
  }
}
