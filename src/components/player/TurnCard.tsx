'use client'

import { currentTurns } from '@/lib/turns'
import type { PlayerRow, RoomRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    you: 'Bạn',
    head: (round: number) => `Vòng ${round} · Đi trước`,
    mine: 'Bạn đi trước vòng này!',
    next: (name: string) => `Vòng sau: ${name}`,
  },
  en: {
    you: 'You',
    head: (round: number) => `Round ${round} · First player`,
    mine: 'You go first this round!',
    next: (name: string) => `Next round: ${name}`,
  },
})

interface Props {
  room: RoomRow
  players: PlayerRow[]
  /** This phone's player, to say "Bạn" instead of the name. */
  meId: string | null
}

/** Phone: who goes first this round and next round; highlighted when it is this player. */
export function TurnCard({ room, players, meId }: Props) {
  const t = useTexts(T)
  const { current, next } = currentTurns(room, players)
  if (!current?.leader) return null
  const mine = current.leader.id === meId
  const nextName = next?.leader ? (next.leader.id === meId ? t.you : next.leader.name) : null

  return (
    <section
      className={`rounded-2xl border-2 px-4 py-2.5 shadow-md ${
        mine ? 'border-white bg-amber-300 text-ink' : 'border-white/20 bg-[rgb(52_31_13)] text-paper'
      }`}
      aria-live="polite"
    >
      <p className="text-xs font-extrabold tracking-wide uppercase opacity-75">
        {t.head(current.round)}
      </p>
      <p className="font-display truncate text-2xl leading-tight font-extrabold">
        {mine ? t.mine : current.leader.name}
      </p>
      {nextName && <p className="text-sm font-semibold opacity-80">{t.next(nextName)}</p>}
    </section>
  )
}
