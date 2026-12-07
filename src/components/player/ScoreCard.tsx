'use client'

import { motion, useReducedMotion } from 'motion/react'

interface Props {
  score: number
  rank: number
  total: number
  finished: boolean
}

/** The current player's live score and rank. */
export function ScoreCard({ score, rank, total, finished }: Props) {
  const reduced = useReducedMotion() ?? false
  return (
    <section className="paper-card flex items-center gap-3 px-5 pt-3 pb-2" aria-live="polite">
      <div className="flex-1">
        <p className="text-base font-bold text-ink-soft">{finished ? 'Kết quả cuối' : 'Điểm tạm tính'}</p>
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
        <span className="block text-base font-bold text-ink-soft">Hạng</span>
        {rank}/{total}
      </p>
    </section>
  )
}
