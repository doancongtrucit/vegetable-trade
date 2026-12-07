'use client'

import { motion } from 'motion/react'
import { memo } from 'react'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'
import type { RoundSlot } from '@/lib/turns'

const T = texts({
  vi: {
    rounds: 'Các vòng chơi',
    round: (n: number) => `Vòng ${n}`,
    first: (n: number) => `Vòng ${n} · Đi trước`,
    next: 'Vòng sau',
  },
  en: {
    rounds: 'Rounds',
    round: (n: number) => `Round ${n}`,
    first: (n: number) => `Round ${n} · First`,
    next: 'Next round',
  },
})

interface Props {
  slots: RoundSlot[]
  reduced: boolean
}

/**
 * Every round of the game as a pill with its first player: finished rounds ticked off, the
 * current one lifted and labelled "Đi trước", the next one marked "Vòng sau". Memoized: the
 * board passes the same slots until the round or the turn order's names change.
 */
export const RoundTrack = memo(function RoundTrack({ slots, reduced }: Props) {
  const t = useTexts(T)
  if (slots.length === 0) return null
  const currentIdx = slots.findIndex((s) => s.state === 'current')
  return (
    <ol className="flex shrink-0 items-stretch gap-1.5" aria-label={t.rounds}>
      {slots.map((s, i) => {
        const current = s.state === 'current'
        const next = currentIdx >= 0 && i === currentIdx + 1
        const done = s.state === 'done'
        return (
          <motion.li
            key={s.round}
            layout={!reduced}
            className={`relative flex min-w-0 flex-1 items-center gap-2 rounded-xl border-2 px-2.5 py-1 ${
              current
                ? 'flex-[2] border-amber-300 bg-amber-300 text-ink shadow-lg'
                : done
                  ? 'border-white/10 bg-black/25 text-paper/55'
                  : next
                    ? 'border-amber-300/70 bg-[rgb(52_31_13)] text-paper'
                    : 'border-white/15 bg-[rgb(52_31_13)]/80 text-paper/85'
            }`}
            aria-current={current ? 'step' : undefined}
          >
            <span
              className={`font-display shrink-0 text-2xl leading-none font-extrabold ${
                current ? '' : 'opacity-90'
              }`}
            >
              {done ? '✓' : s.round}
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              {(current || next) && (
                <span className="text-[11px] font-extrabold tracking-wide uppercase opacity-80">
                  {current ? t.first(s.round) : t.next}
                </span>
              )}
              <span className={`truncate font-bold ${current ? 'text-lg' : 'text-sm'}`}>
                {s.leader?.name ?? t.round(s.round)}
              </span>
            </span>
          </motion.li>
        )
      })}
    </ol>
  )
})
