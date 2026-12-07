'use client'

import { LayoutGroup, motion } from 'motion/react'
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { MAX_PRICE, MIN_PRICE, priceLevels } from '@/game/engine'
import { VEG_IDS, type VegId, type VegRecord } from '@/game/vegetables'
import { texts } from '@/i18n/lang'
import { useTexts, useVegName } from '@/i18n/LangProvider'
import { priceMove, TONE_COLOR, type PriceMove } from '@/lib/market'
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
const NONE: VegId[] = []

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
const NUMERAL_SIZE = 'min(64px, 78cqh)'
/** Also bounded by the row width, so a phone in portrait gets smaller tokens. */
const TOKEN_SIZE = 'min(76px, 70cqh, 10cqw)'

/**
 * Where a crash stands for the room update `key`: `spent` once the shown prices move on from
 * the ones that update produced (the host stages or drags the next round).
 */
interface CrashSeen {
  key: number
  prices: VegRecord
  spent: boolean
}

/**
 * The 0–5 price ladder: six cream paper cards with each vegetable's token on its level.
 * Memoized: player count saves re-render the board but change none of these props.
 */
export const PriceTrack = memo(function PriceTrack({
  prices,
  market = false,
  staged = NONE,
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
  const dropShown = drop && drop.version === crashKey && drop.basis === prices ? drop : null
  const shown = useMemo(
    () => (dropShown ? { ...prices, [dropShown.id]: dropShown.level } : prices),
    [prices, dropShown],
  )
  const canDrag = Boolean(onMoveVeg) && !moveDisabled
  const moves = useMemo(() => {
    const out = {} as Record<VegId, PriceMove | null>
    for (const id of VEG_IDS) out[id] = priceMove(reference, shown, id)
    return out
  }, [reference, shown])

  // The crash shake + delayed drop belongs to the room update that recorded it. `crashed` stays
  // set for the whole next round, so once the shown prices move on (the host stages or drags),
  // crashed tokens slide like the others instead of shaking again and moving late.
  const [crashSeen, setCrashSeen] = useState<CrashSeen>({ key: crashKey, prices, spent: false })
  if (crashSeen.key !== crashKey) {
    setCrashSeen({ key: crashKey, prices, spent: false })
  } else if (!crashSeen.spent && (crashSeen.prices !== prices || dropShown)) {
    setCrashSeen({ ...crashSeen, spent: true })
  }
  const landing = crashSeen.key === crashKey && !crashSeen.spent ? crashed : NONE

  /** Price row under a client-space point (by height only, so a sloppy drop still lands). */
  const levelAt = useCallback((point: DragPoint): number | null => {
    const track = trackRef.current?.getBoundingClientRect()
    if (!track || point.x < track.left - 40 || point.x > track.right + 40) return null
    const rows = trackRef.current?.querySelectorAll<HTMLElement>('[data-price-level]') ?? []
    for (const row of rows) {
      const r = row.getBoundingClientRect()
      if (point.y >= r.top - 4 && point.y <= r.bottom + 4) return Number(row.dataset.priceLevel)
    }
    return null
  }, [])

  // Token handlers are shared and stable (VegToken is memoized); setting the same state again
  // is a no-op render, so the drag move needs no current values.
  const onDragMove = useCallback(
    (id: VegId, point: DragPoint) => {
      setDragging(id)
      setHoverLevel(levelAt(point))
    },
    [levelAt],
  )

  // The drop reads the latest render's values through a ref, kept stable for the tokens.
  const latest = useRef({ shown, prices, crashKey, onMoveVeg })
  useLayoutEffect(() => {
    latest.current = { shown, prices, crashKey, onMoveVeg }
  })
  const onDrop = useCallback(
    (id: VegId, point: DragPoint) => {
      const level = levelAt(point)
      setDragging(null)
      setHoverLevel(null)
      const { shown, prices, crashKey, onMoveVeg } = latest.current
      if (level === null || level === shown[id] || !onMoveVeg) return
      setDrop({ id, level, version: crashKey, basis: prices })
      void onMoveVeg(id, level).then((err) => {
        if (err !== null) setDrop(null)
      })
    },
    [levelAt],
  )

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
              <span className="flex w-12 shrink-0 flex-col items-center fit:w-[72px]">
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
                    crashed={landing.includes(id)}
                    crashKey={crashKey}
                    reduced={reduced}
                    size={TOKEN_SIZE}
                    crowd={here.length}
                    staged={staged.includes(id)}
                    move={moves[id]}
                    draggable={canDrag}
                    onDragMove={onDragMove}
                    onDrop={onDrop}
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
})
