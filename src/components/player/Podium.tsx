import { rankPlayers } from '@/game/score'
import type { VegRecord } from '@/game/vegetables'
import type { PlayerRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: { rank: 'Hạng ' },
  en: { rank: 'Rank ' },
})

const MEDALS = ['🥇', '🥈', '🥉']
// DOM order 1st, 2nd, 3rd (screen readers); visual order 2nd, 1st, 3rd
const VISUAL_ORDER = [2, 1, 3]
const HEIGHTS = ['h-24', 'h-16', 'h-12']

/** Top 3 at game end (ties share a rank, so the medal follows the rank). */
export function Podium({ players, prices }: { players: PlayerRow[]; prices: VegRecord }) {
  const t = useTexts(T)
  const top = rankPlayers(players, prices).slice(0, 3)
  if (top.length === 0) return null
  return (
    <section className="paper-card px-3 pt-4 pb-3" aria-label="Top 3">
      <ol className="flex items-end justify-center gap-2">
        {top.map((p, i) => {
          return (
            <li key={p.id} className="flex w-1/3 min-w-0 flex-col items-center" style={{ order: VISUAL_ORDER[i] }}>
              <span className="text-4xl" aria-hidden>{MEDALS[p.rank - 1] ?? ''}</span>
              <span className="w-full truncate text-center text-base font-bold">{p.name}</span>
              <span className="font-display text-2xl leading-none font-extrabold tabular-nums">{p.score}</span>
              <div
                className={`mt-1 w-full rounded-t-xl bg-wood ${HEIGHTS[p.rank - 1] ?? HEIGHTS[2]} flex items-start justify-center pt-1 text-xl font-extrabold text-paper`}
              >
                <span className="sr-only">{t.rank}</span>
                {p.rank}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
