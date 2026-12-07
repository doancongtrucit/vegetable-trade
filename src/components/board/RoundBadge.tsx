import { type Lang, texts } from '@/i18n/lang'
import { useLang } from '@/i18n/LangProvider'
import type { RoomRow } from '@/server/store'

const T = texts({
  vi: { setup: 'Chuẩn bị', finished: 'Kết thúc', round: (n: number, total: number) => `Vòng ${n}/${total}` },
  en: { setup: 'Setup', finished: 'Game over', round: (n: number, total: number) => `Round ${n}/${total}` },
})

/** room.round counts completed rounds, so while playing the current round is round + 1. */
export function roundLabel(
  status: RoomRow['status'],
  round: number,
  total: number,
  lang: Lang = 'vi',
): string {
  const t = T[lang]
  if (status === 'setup') return t.setup
  if (status === 'finished') return t.finished
  return t.round(Math.min(round + 1, total), total)
}

export function RoundBadge({
  status,
  round,
  total,
}: {
  status: RoomRow['status']
  round: number
  total: number
}) {
  const { lang } = useLang()
  return (
    <div
      className="paper-card font-display px-7 pt-2 pb-1 text-[40px] leading-tight font-extrabold text-ink"
      aria-live="polite"
    >
      {roundLabel(status, round, total, lang)}
    </div>
  )
}
