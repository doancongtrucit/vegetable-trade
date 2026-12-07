'use client'

import { motion } from 'motion/react'
import { VegIcon } from '@/components/VegIcon'
import { MAX_PRICE } from '@/game/engine'
import { VEG_IDS, VEGETABLES, type VegId, type VegRecord } from '@/game/vegetables'
import {
  formatMove,
  formatPct,
  moveTone,
  priceMove,
  priceSeries,
  priceTone,
  referencePrices,
  TONE_COLOR,
} from '@/lib/market'
import { useCrashAlert } from '@/lib/crash-alert'
import { crashedVegs, diffPrices } from '@/lib/price-diff'
import type { RoomRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts, useVegName } from '@/i18n/LangProvider'

const T = texts({
  vi: { board: 'Bảng giá', crash: 'SẬP!' },
  en: { board: 'Price board', crash: 'CRASH!' },
})

const FLASH_S = 1.5
const SPARK_W = 56
const SPARK_H = 24

/** Tiny price line for one vegetable across the rounds so far. */
function Sparkline({ series, id }: { series: VegRecord[]; id: VegId }) {
  const step = series.length > 1 ? SPARK_W / (series.length - 1) : 0
  const y = (p: number) => 2 + ((MAX_PRICE - p) / MAX_PRICE) * (SPARK_H - 4)
  const points = series.map((p, i) => `${i * step},${y(p[id])}`).join(' ')
  const last = series[series.length - 1][id]
  return (
    <svg width={SPARK_W} height={SPARK_H} className="shrink-0" aria-hidden>
      {series.length > 1 && (
        <polyline
          points={points}
          fill="none"
          stroke={VEGETABLES[id].color}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
      <circle cx={(series.length - 1) * step} cy={y(last)} r={2.5} fill={VEGETABLES[id].color} />
    </svg>
  )
}

/** Stock-board price list (phone): price, move vs the previous round, sparkline. */
export function MiniPriceList({ room, prevRoom }: { room: RoomRow; prevRoom: RoomRow | null }) {
  const t = useTexts(T)
  const vegName = useVegName()
  const diff = prevRoom ? diffPrices(prevRoom.prices, room.prices) : null
  const crashed = crashedVegs(prevRoom, room)
  useCrashAlert(room.version, crashed.length > 0, 'vibrate')
  const reference = referencePrices(room)
  const series = priceSeries(room)

  return (
    <section className="paper-card px-3 pt-3 pb-2" aria-label={t.board}>
      <ul className="flex flex-col">
        {VEG_IDS.map((id) => {
          const change = diff?.[id] ?? 'same'
          const crash = crashed.includes(id)
          const move = priceMove(reference, room.prices, id)
          const pct = move ? formatPct(move) : ''
          return (
            <li
              key={id}
              className="flex items-center gap-2 border-b border-paper-edge py-1.5 last:border-0"
            >
              <VegIcon id={id} size={36} />
              <span className="relative min-w-0 flex-1 truncate text-lg font-bold">
                {vegName(id)}
                {crash && (
                  <motion.span
                    key={`crash-${room.version}`}
                    initial={{ opacity: 1 }}
                    animate={{ opacity: 0 }}
                    transition={{ delay: FLASH_S - 0.4, duration: 0.4 }}
                    className="ml-1.5 rounded-md bg-crash px-1.5 align-middle text-sm font-extrabold text-white"
                  >
                    {t.crash}
                  </motion.span>
                )}
              </span>
              <Sparkline series={series} id={id} />
              {move && (
                <span
                  className="flex w-[58px] shrink-0 flex-col items-end leading-tight font-extrabold tabular-nums"
                  style={{ color: TONE_COLOR[moveTone(move)] }}
                >
                  <span className="text-sm">{formatMove(move)}</span>
                  {pct && <span className="text-xs">{pct}</span>}
                </span>
              )}
              <motion.span
                key={`p-${room.prices[id]}`}
                initial={change === 'same' ? false : { scale: 1.4 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                className="font-display w-8 text-right text-4xl leading-none font-extrabold tabular-nums"
                style={{
                  color: TONE_COLOR[priceTone(room.prices[id], move)],
                  textShadow: '0 1px 0 rgb(59 42 26 / 0.35)',
                }}
              >
                {room.prices[id]}
              </motion.span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
