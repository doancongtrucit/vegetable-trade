'use client'

import { memo } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { VEG_IDS, type VegRecord } from '@/game/vegetables'
import { useVegName } from '@/i18n/LangProvider'
import {
  formatMove,
  formatPct,
  moveTone,
  priceMove,
  priceTone,
  TONE_COLOR_DARK,
} from '@/lib/market'

interface Props {
  prices: VegRecord
  reference: VegRecord | null
}

/** Scrolling stock-ticker strip: price and today's move for every vegetable. Memoized. */
export const Ticker = memo(function Ticker({ prices, reference }: Props) {
  const vegName = useVegName()
  const items = (copy: string) =>
    VEG_IDS.map((id) => {
      const move = priceMove(reference, prices, id)
      return (
        <span key={`${copy}-${id}`} className="flex shrink-0 items-center gap-2 px-5">
          <VegIcon id={id} size={24} />
          <span className="font-bold tracking-wide uppercase">{vegName(id)}</span>
          <span
            className="font-display text-xl leading-none font-extrabold tabular-nums"
            style={{ color: TONE_COLOR_DARK[priceTone(prices[id], move)] }}
          >
            {prices[id]}
          </span>
          {move && (
            <span
              className="font-bold tabular-nums"
              style={{ color: TONE_COLOR_DARK[moveTone(move)] }}
            >
              {formatMove(move)} {formatPct(move)}
            </span>
          )}
        </span>
      )
    })

  return (
    <div className="market-panel relative h-10 shrink-0 overflow-hidden" aria-hidden>
      <div className="ticker-track flex h-full w-max items-center whitespace-nowrap">
        {items('a')}
        {items('b')}
      </div>
    </div>
  )
})
