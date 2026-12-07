'use client'

import { memo } from 'react'
import { MAX_PRICE } from '@/game/engine'
import { VEG_IDS, VEGETABLES, type VegRecord } from '@/game/vegetables'
import { texts } from '@/i18n/lang'
import { useTexts, useVegName } from '@/i18n/LangProvider'
import { TONE_COLOR_DARK } from '@/lib/market'

const T = texts({
  vi: { label: 'Biểu đồ giá theo vòng', title: 'Biểu đồ giá', byRound: 'theo vòng', start: 'BĐ' },
  en: { label: 'Price chart by round', title: 'Price chart', byRound: 'by round', start: 'Start' },
})

const W = 280
const H = 115
const PAD = { left: 22, right: 10, top: 10, bottom: 20 }
const Y_STEP = (H - PAD.top - PAD.bottom) / MAX_PRICE
/** Equal prices would hide each other: nudge each line a little. */
const NUDGE = 1.8

const y = (price: number, idx: number) =>
  PAD.top + (MAX_PRICE - price) * Y_STEP + (idx - (VEG_IDS.length - 1) / 2) * NUDGE

/**
 * Line chart of every vegetable's price per round (start = "BĐ"), stock-terminal style.
 * Memoized: the series only changes with the room.
 */
export const PriceChart = memo(function PriceChart({
  series,
  totalRounds,
}: {
  series: VegRecord[]
  totalRounds: number
}) {
  const t = useTexts(T)
  const vegName = useVegName()
  const last = series.length - 1
  const xStep = (W - PAD.left - PAD.right) / totalRounds
  const x = (round: number) => PAD.left + round * xStep
  return (
    <figure className="market-panel px-2 pt-2 pb-1.5" aria-label={t.label}>
      <figcaption className="flex items-center justify-between px-1 pb-1 text-sm font-bold">
        <span>{t.title}</span>
        <span className="text-xs font-semibold opacity-60">{t.byRound}</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="block max-h-[min(200px,max(80px,calc(100dvh-700px)))]" role="img" aria-hidden>
        {Array.from({ length: MAX_PRICE + 1 }, (_, p) => (
          <g key={p}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(p, 2)}
              y2={y(p, 2)}
              stroke={
                p === MAX_PRICE
                  ? TONE_COLOR_DARK.ceiling
                  : p === 0
                    ? TONE_COLOR_DARK.floor
                    : '#ffffff'
              }
              strokeOpacity={p === MAX_PRICE || p === 0 ? 0.45 : 0.08}
              strokeDasharray={p === MAX_PRICE || p === 0 ? '3 3' : undefined}
            />
            <text
              x={PAD.left - 7}
              y={y(p, 2) + 4}
              textAnchor="end"
              fontSize={11}
              fontWeight={700}
              fill={
                p === MAX_PRICE
                  ? TONE_COLOR_DARK.ceiling
                  : p === 0
                    ? TONE_COLOR_DARK.floor
                    : '#9ca3af'
              }
            >
              {p}
            </text>
          </g>
        ))}
        {Array.from({ length: totalRounds + 1 }, (_, r) => (
          <text
            key={r}
            x={x(r)}
            y={H - 5}
            textAnchor="middle"
            fontSize={10}
            fontWeight={r === last ? 800 : 600}
            fill={r === last ? '#fbbf24' : '#6b7280'}
          >
            {r === 0 ? t.start : r}
          </text>
        ))}
        {VEG_IDS.map((id, idx) => {
          const color = VEGETABLES[id].color
          const points = series.map((p, r) => `${x(r)},${y(p[id], idx)}`).join(' ')
          return (
            <g key={id}>
              {series.length > 1 && (
                <polyline
                  points={points}
                  fill="none"
                  stroke={color}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
              {series.map((p, r) => (
                <circle
                  key={r}
                  cx={x(r)}
                  cy={y(p[id], idx)}
                  r={r === last ? 4 : 2.2}
                  fill={color}
                  stroke={r === last ? '#fff' : 'none'}
                  strokeWidth={1.5}
                />
              ))}
            </g>
          )
        })}
      </svg>
      <ul className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 px-1 pt-1 text-[11px] font-bold">
        {VEG_IDS.map((id) => (
          <li key={id} className="flex items-center gap-1">
            <span className="h-2 w-3 rounded-sm" style={{ background: VEGETABLES[id].color }} />
            {vegName(id)}
          </li>
        ))}
      </ul>
    </figure>
  )
})
