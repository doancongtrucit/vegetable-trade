'use client'

import { LayoutGroup, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { MAX_PRICE, MIN_PRICE, priceLevels } from '@/game/engine'
import { VEG_IDS, type VegId, type VegRecord } from '@/game/vegetables'
import { texts } from '@/i18n/lang'
import { useTexts, useVegName } from '@/i18n/LangProvider'
import { priceMove, TONE_COLOR } from '@/lib/market'
import { type DragPoint, VegToken } from './VegToken'

const T = texts({
  vi: { price: (n: number) => `Giá ${n}`, max: 'TRẦN', min: 'SÀN', crash: 'SẬP GIÁ!' },
  en: { price: (n: number) => `Price ${n}`, max: 'MAX', min: 'MIN', crash: 'CRASH!' },
})

/** Top row is MAX_PRICE, bottom row is 0: rising prices slide up, crashes fall down. */
const LEVELS = priceLevels(false).reverse()
/** "Biến động thị trường": no row 4. */
const MARKET_LEVELS = priceLevels(true).reverse()
const BANNER = { opacity: [0, 1, 1, 0], scale: [0.6, 1.12, 1, 0.95] }
const BANNER_REDUCED = { opacity: [0, 1, 1, 0] }
const BANNER_TRANSITION = { duration: 1.2, times: [0, 0.15, 0.82, 1] }

interface Props {
  prices: VegRecord
  /** "Biến động thị trường": the track has no row 4. */
  market?: boolean
  /** Vegetables whose shown price is the host's not yet confirmed round (drag or pad). */
  staged?: VegId[]
  crashed: VegId[]
  /** Identifies the room update that produced `crashed` (e.g. room.version). */
  crashKey: number
  reduced: boolean
  /** Reference prices for the ▲/▼ chips (null before the game). */
  reference: VegRecord | null
  /** Host only: drop a vegetable on another row. Resolves to null on success. */
  onMoveVeg?: (id: VegId, level: number) => Promise<string | null>
  /** A host action is in flight: dragging is paused. */
  moveDisabled?: boolean
}

/**
 * Optimistic drop: shown until the room changes version or the shown prices change (a staged
 * round already includes the drop), or the action fails.
 */
interface Drop {
  id: VegId
  level: number
  version: number
  basis: VegRecord
}

/** Rows are size containers, so numerals and tokens scale to the height left for the track. */
const ROW_STYLE = { containerType: 'size' } as const
const NUMERAL_SIZE = 'min(84px, 84cqh)'
/** Also bounded by the row width, so a phone in portrait gets smaller tokens. */
const TOKEN_SIZE = 'min(104px, 74cqh, 10cqw)'
/** With four or more on one level the name pills would not fit: show only the move chip. */
const COMPACT_AT = 4

/** The 0–5 price ladder: six cream paper cards with each vegetable's token on its level. */
export function PriceTrack({
  prices,
  market = false,
  staged = [],
  crashed,
  crashKey,
  reduced,
  reference,
  onMoveVeg,
  moveDisabled = false,
}: Props) {
  const t = useTexts(T)
  const vegName = useVegName()
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState<VegId | null>(null)
  const [hoverLevel, setHoverLevel] = useState<number | null>(null)
  const [drop, setDrop] = useState<Drop | null>(null)

  // The optimistic drop only applies to the prices it was made on (crashKey = room version).
  const shown =
    drop && drop.version === crashKey && drop.basis === prices
      ? { ...prices, [drop.id]: drop.level }
      : prices
  const canDrag = Boolean(onMoveVeg) && !moveDisabled

  /** Price row under a client-space point (by height only, so a sloppy drop still lands). */
  function levelAt(point: DragPoint): number | null {
    const track = trackRef.current?.getBoundingClientRect()
    if (!track || point.x < track.left - 40 || point.x > track.right + 40) return null
    const rows = trackRef.current?.querySelectorAll<HTMLElement>('[data-price-level]') ?? []
    for (const row of rows) {
      const r = row.getBoundingClientRect()
      if (point.y >= r.top - 4 && point.y <= r.bottom + 4) return Number(row.dataset.priceLevel)
    }
    return null
  }

  function onDragMove(id: VegId, point: DragPoint) {
    if (dragging !== id) setDragging(id)
    const level = levelAt(point)
    if (level !== hoverLevel) setHoverLevel(level)
  }

  async function onDrop(id: VegId, point: DragPoint) {
    const level = levelAt(point)
    setDragging(null)
    setHoverLevel(null)
    if (level === null || level === shown[id] || !onMoveVeg) return
    setDrop({ id, level, version: crashKey, basis: prices })
    if ((await onMoveVeg(id, level)) !== null) setDrop(null)
  }

  const levels = market ? MARKET_LEVELS : LEVELS
  return (
    <div
      ref={trackRef}
      className="relative grid h-full min-h-0 gap-2"
      style={{ gridTemplateRows: `repeat(${levels.length}, minmax(0, 1fr))` }}
    >
      <LayoutGroup>
        {levels.map((level) => {
          const here = VEG_IDS.filter((id) => shown[id] === level)
          const limit = level === MAX_PRICE ? 'ceiling' : level === MIN_PRICE ? 'floor' : null
          const target = dragging !== null && hoverLevel === level
          return (
            <div
              key={level}
              data-price-level={level}
              className={`paper-card relative flex min-h-0 items-center gap-2 pr-2 pl-1.5 transition-shadow fit:gap-4 fit:pr-4 fit:pl-3 ${
                target ? 'ring-4 ring-amber-400' : ''
              }`}
              // A row is a stacking context (size container): lift the one being dragged from.
              style={{ ...ROW_STYLE, zIndex: dragging && here.includes(dragging) ? 30 : undefined }}
              aria-label={t.price(level)}
            >
              <span className="flex w-12 shrink-0 flex-col items-center fit:w-[84px]">
                <span
                  className="font-display leading-none font-extrabold text-ink"
                  style={{ fontSize: NUMERAL_SIZE, textShadow: '0 2px 0 var(--paper-edge)' }}
                >
                  {level}
                </span>
                {limit && (
                  <span
                    className="rounded px-1.5 text-xs leading-tight font-extrabold tracking-wider text-white"
                    style={{ background: TONE_COLOR[limit] }}
                  >
                    {limit === 'ceiling' ? t.max : t.min}
                  </span>
                )}
              </span>
              <span className="h-[70%] w-[3px] shrink-0 rounded bg-paper-edge" aria-hidden />
              {/* A narrow phone row cannot hold five tokens on one line: they wrap. */}
              <div className="flex min-w-0 flex-1 flex-wrap content-center items-center gap-x-2 gap-y-1 fit:gap-x-3">
                {here.map((id) => (
                  <VegToken
                    key={id}
                    id={id}
                    crashed={crashed.includes(id)}
                    crashKey={crashKey}
                    reduced={reduced}
                    size={TOKEN_SIZE}
                    compact={here.length >= COMPACT_AT}
                    staged={staged.includes(id)}
                    move={priceMove(reference, shown, id)}
                    draggable={canDrag}
                    onDragMove={(p) => onDragMove(id, p)}
                    onDrop={(p) => void onDrop(id, p)}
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
                {t.crash}
              </span>
              <span className="font-display text-3xl font-bold">{vegName(id)}</span>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
