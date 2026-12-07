import { TOTAL_ROUNDS } from '@/game/engine'
import type { RoomRow } from '@/server/store'

/** room.round counts completed rounds, so while playing the current round is round + 1. */
export function roundLabel(status: RoomRow['status'], round: number): string {
  if (status === 'setup') return 'Chuẩn bị'
  if (status === 'finished') return 'Kết thúc'
  return `Vòng ${Math.min(round + 1, TOTAL_ROUNDS)}/${TOTAL_ROUNDS}`
}

export function RoundBadge({ status, round }: { status: RoomRow['status']; round: number }) {
  return (
    <div
      className="paper-card font-display px-7 pt-2 pb-1 text-[40px] leading-tight font-extrabold text-ink"
      aria-live="polite"
    >
      {roundLabel(status, round)}
    </div>
  )
}
