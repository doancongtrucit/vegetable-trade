'use client'

import { LayoutGroup, motion } from 'motion/react'
import { VegIcon } from '@/components/VegIcon'
import { MAX_PRICE } from '@/game/engine'
import { VEG_IDS, VEGETABLES, type VegId, type VegRecord } from '@/game/vegetables'
import { VegToken } from './VegToken'

/** Top row is MAX_PRICE, bottom row is 0: rising prices slide up, crashes fall down. */
const LEVELS = Array.from({ length: MAX_PRICE + 1 }, (_, i) => MAX_PRICE - i)
const BANNER = { opacity: [0, 1, 1, 0], scale: [0.6, 1.12, 1, 0.95] }
const BANNER_REDUCED = { opacity: [0, 1, 1, 0] }
const BANNER_TRANSITION = { duration: 1.2, times: [0, 0.15, 0.82, 1] }

interface Props {
  prices: VegRecord
  crashed: VegId[]
  /** Identifies the room update that produced `crashed` (e.g. room.version). */
  crashKey: number
  reduced: boolean
}

/** Rows are size containers, so numerals and tokens scale to the height left for the track. */
const ROW_STYLE = { containerType: 'size' } as const
const NUMERAL_SIZE = 'min(72px, 84cqh)'
const TOKEN_SIZE = 'min(64px, 74cqh)'
/** With all five on one level the name pills would not fit beside each other. */
const COMPACT_AT = 5

/** The 0–5 price ladder: six cream paper cards with each vegetable's token on its level. */
export function PriceTrack({ prices, crashed, crashKey, reduced }: Props) {
  return (
    <div className="relative grid h-full min-h-0 grid-rows-6 gap-2">
      <LayoutGroup>
        {LEVELS.map((level) => {
          const here = VEG_IDS.filter((id) => prices[id] === level)
          return (
            <div
              key={level}
              className="paper-card flex min-h-0 items-center gap-4 pr-4 pl-3"
              style={ROW_STYLE}
              aria-label={`Giá ${level}`}
            >
              <span
                className="font-display w-[84px] shrink-0 text-center leading-none font-extrabold text-ink"
                style={{ fontSize: NUMERAL_SIZE, textShadow: '0 2px 0 var(--paper-edge)' }}
              >
                {level}
              </span>
              <span className="h-[70%] w-[3px] shrink-0 rounded bg-paper-edge" aria-hidden />
              <div className="flex min-w-0 flex-1 items-center gap-3">
                {here.map((id) => (
                  <VegToken
                    key={id}
                    id={id}
                    crashed={crashed.includes(id)}
                    crashKey={crashKey}
                    reduced={reduced}
                    size={TOKEN_SIZE}
                    compact={here.length >= COMPACT_AT}
                  />
                ))}
              </div>
            </div>
          )
        })}
      </LayoutGroup>

      {crashed.length > 0 && (
        <div
          className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-3"
          role="status"
          aria-live="assertive"
        >
          {crashed.map((id) => (
            <motion.div
              key={`${id}-${crashKey}`}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={reduced ? BANNER_REDUCED : BANNER}
              transition={BANNER_TRANSITION}
              className="flex items-center gap-4 rounded-2xl border-4 border-white bg-crash px-8 py-3 text-white shadow-2xl"
              style={{ rotate: '-3deg' }}
            >
              <VegIcon id={id} size={64} />
              <span className="font-display text-[64px] leading-none font-extrabold tracking-wide">
                SẬP GIÁ!
              </span>
              <span className="font-display text-3xl font-bold">{VEGETABLES[id].name}</span>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
