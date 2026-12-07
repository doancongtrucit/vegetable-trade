'use client'

import { motion, useReducedMotion } from 'motion/react'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: { final: 'Kết quả cuối', live: 'Điểm tạm tính', rank: 'Hạng' },
  en: { final: 'Final score', live: 'Score so far', rank: 'Rank' },
})

interface Props {
  score: number
  rank: number
  total: number
  finished: boolean
}

/** The current player's live score and rank. */
export function ScoreCard({ score, rank, total, finished }: Props) {
  const t = useTexts(T)
  const reduced = useReducedMotion() ?? false
  return (
    <section className="paper-card flex items-center gap-3 px-5 pt-3 pb-2" aria-live="polite">
      <div className="flex-1">
        <p className="text-base font-bold text-ink-soft">{finished ? t.final : t.live}</p>
        <motion.p
          key={score}
          initial={reduced ? false : { scale: 1.2, color: '#c2381f' }}
          animate={{ scale: 1, color: '#3b2a1a' }}
          transition={{ duration: 0.5 }}
          className="font-display origin-left text-6xl leading-none font-extrabold tabular-nums"
        >
          {score}
        </motion.p>
      </div>
      <p className="font-display text-right text-3xl leading-none font-extrabold text-ink">
        <span className="block text-base font-bold text-ink-soft">{t.rank}</span>
        {rank}/{total}
      </p>
    </section>
  )
}
