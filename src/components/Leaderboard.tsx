'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { rankPlayers } from '@/game/score'
import { VEG_IDS, type VegRecord } from '@/game/vegetables'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'
import type { PlayerRow } from '@/server/store'

const T = texts({
  vi: { results: 'Kết quả', title: 'Bảng xếp hạng', empty: 'Chưa có người chơi' },
  en: { results: 'Results', title: 'Leaderboard', empty: 'No players yet' },
})

const MEDALS = ['🥇', '🥈', '🥉']

interface Props {
  players: PlayerRow[]
  prices: VegRecord
  finished: boolean
  /** Tap a row to show that player's card counts. */
  expandable?: boolean
  /** Tighter rows (the tablet board's side column), so 5–6 players fit. */
  dense?: boolean
}

/** Players ranked by current score (public info). Responsive: fills its container's width. */
export function Leaderboard({ players, prices, finished, expandable = false, dense = false }: Props) {
  const t = useTexts(T)
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set())
  const reduced = useReducedMotion() ?? false
  const ranked = rankPlayers(players, prices)

  const toggle = (id: string) =>
    setOpenIds((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <section className="paper-card flex min-h-0 w-full flex-col p-3 sm:p-4">
      <h2 className="font-display px-1 text-2xl leading-tight font-extrabold text-ink">
        {finished ? t.results : t.title}
      </h2>
      {ranked.length === 0 ? (
        <p className="px-1 py-3 text-ink-soft">{t.empty}</p>
      ) : (
        <ol className="mt-1 flex min-h-0 flex-col gap-1 overflow-y-auto py-1">
          {ranked.map((p) => {
            const open = expandable && openIds.has(p.id)
            const medal = finished ? MEDALS[p.rank - 1] : undefined
            const row = (
              <>
                <span
                  className={`font-display w-9 shrink-0 text-center font-extrabold text-ink-soft ${dense ? 'text-xl' : 'text-2xl'}`}
                >
                  {medal ?? p.rank}
                </span>
                <span
                  className={`min-w-0 flex-1 truncate font-bold text-ink ${dense ? 'text-lg' : 'text-lg sm:text-xl'}`}
                >
                  {p.name}
                </span>
                <motion.span
                  key={p.score}
                  initial={reduced ? false : { scale: 1.25, color: '#c2381f' }}
                  animate={{ scale: 1, color: '#3b2a1a' }}
                  transition={{ duration: 0.5 }}
                  className={`font-display shrink-0 leading-none font-extrabold tabular-nums ${dense ? 'text-2xl' : 'text-3xl'}`}
                >
                  {p.score}
                </motion.span>
              </>
            )
            return (
              <li key={p.id} className="rounded-xl odd:bg-paper-edge/35">
                {expandable ? (
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    aria-expanded={open}
                    className={`flex w-full items-center gap-2 px-1 text-left ${dense ? 'min-h-8 py-0.5' : 'min-h-11 py-2'}`}
                  >
                    {row}
                  </button>
                ) : (
                  <div className={`flex items-center gap-2 px-1 ${dense ? 'py-1' : 'py-2'}`}>{row}</div>
                )}
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      initial={reduced ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap gap-x-3 gap-y-1 px-2 pb-2 pl-11">
                        {VEG_IDS.map((id) => (
                          <span key={id} className="flex items-center gap-1 text-lg font-bold text-ink">
                            <VegIcon id={id} size={28} />
                            <span className="tabular-nums">×{p.counts[id]}</span>
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
