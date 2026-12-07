'use client'

import { motion, type PanInfo } from 'motion/react'
import { memo } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { VEGETABLES, type VegId } from '@/game/vegetables'
import { texts } from '@/i18n/lang'
import { useTexts, useVegName } from '@/i18n/LangProvider'
import { moveTone, TONE_COLOR, type PriceMove } from '@/lib/market'

const T = texts({
  vi: { drag: 'kéo để đổi giá' },
  en: { drag: 'drag to change price' },
})

const SHAKE ={ x: [0, -9, 9, -7, 7, -4, 4, 0], rotate: [0, -8, 8, -6, 6, 0, 0, 0] }
const SHAKE_TRANSITION = { duration: 0.45, ease: 'easeInOut' } as const
const SLIDE = { type: 'spring', stiffness: 170, damping: 20 } as const
const DROP = { type: 'spring', stiffness: 240, damping: 16, delay: 0.45 } as const
const LIFT = { scale: 1.15, zIndex: 50, cursor: 'grabbing' } as const

/** Client-space pointer position of a drag event. */
export type DragPoint = { x: number; y: number }

interface Props {
  id: VegId
  /**
   * This token's crash is landing now: shake, then drop (delayed slide). Only for the room
   * update that recorded the crash; later moves (the host staging the next round) just slide.
   */
  crashed: boolean
  /** Changes per room update so a new crash replays the shake. */
  crashKey: number
  reduced: boolean
  /** Icon diameter: px or a CSS length (scales with the price row). */
  size: number | string
  /**
   * Tokens sharing this price row. Names show only on a mouse-driven screen and while the row
   * (a size container) is wide enough for all of them; otherwise just the move chip (the icon
   * keeps its accessible name).
   */
  crowd?: number
  /** Host's round entry put it here, not confirmed yet: dashed outline. */
  staged?: boolean
  /** Today's move against the reference price (null before the game). */
  move?: PriceMove | null
  /** Host only: the token can be dragged to another price row. */
  draggable?: boolean
  /** Stable handlers shared by every token (the id says which one moved). */
  onDragMove?: (id: VegId, point: DragPoint) => void
  onDrop?: (id: VegId, point: DragPoint) => void
}

// Name labels only on a mouse-driven board (phones and tablets show the move chip), and only
// from the row width (container query) where N labelled tokens fit on one line: ~210px each
// plus the numeral column. Literal class names so Tailwind generates them.
const NAME_FROM = [
  'mouse:flex',
  'mouse:flex',
  'mouse:@min-[520px]:flex',
  'mouse:@min-[730px]:flex',
  'mouse:@min-[940px]:flex',
  'mouse:@min-[1150px]:flex',
]
const CHIP_UNTIL = [
  'mouse:hidden',
  'mouse:hidden',
  'mouse:@min-[520px]:hidden',
  'mouse:@min-[730px]:hidden',
  'mouse:@min-[940px]:hidden',
  'mouse:@min-[1150px]:hidden',
]

/** Arrow up / arrow down / equals, drawn so it reads at a glance on small screens. */
function MoveArrow({ delta }: { delta: number }) {
  return (
    <svg viewBox="0 0 12 12" className="size-3.5 shrink-0" aria-hidden>
      {delta === 0 ? (
        <path d="M2 4.2h8M2 7.8h8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      ) : (
        <path
          d={delta > 0 ? 'M6 10V2.5M2.5 6 6 2.5 9.5 6' : 'M6 2v7.5M2.5 6 6 9.5 9.5 6'}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

/** "+2" / "−5" / "0" next to its arrow icon. */
function MoveBadge({ move, className = '' }: { move: PriceMove; className?: string }) {
  const n = move.delta
  return (
    <span
      className={`flex items-center gap-0.5 rounded-full px-1.5 text-sm font-extrabold text-white tabular-nums ${className}`}
      style={{ background: TONE_COLOR[moveTone(move)] }}
      aria-hidden
    >
      <MoveArrow delta={n} />
      {n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0'}
    </span>
  )
}

const clientPoint = (info: PanInfo): DragPoint => ({
  x: info.point.x - window.scrollX,
  y: info.point.y - window.scrollY,
})

/**
 * A vegetable token on the price track; moves between rows via shared layoutId. Memoized: with
 * stable props it skips re-renders (and motion's layout measuring) for unrelated updates.
 */
export const VegToken = memo(function VegToken({
  id,
  crashed,
  crashKey,
  reduced,
  size,
  crowd = 1,
  staged = false,
  move = null,
  draggable = false,
  onDragMove,
  onDrop,
}: Props) {
  const t = useTexts(T)
  const vegName = useVegName()
  const veg = VEGETABLES[id]
  return (
    <motion.div
      layoutId={`veg-token-${id}`}
      layout="position"
      transition={{ layout: reduced ? { duration: 0 } : crashed ? DROP : SLIDE }}
      className={`relative flex shrink-0 items-center ${draggable ? 'cursor-grab' : ''}`}
      style={{ zIndex: crashed ? 20 : 10, touchAction: draggable ? 'none' : undefined }}
      drag={draggable}
      dragSnapToOrigin
      dragMomentum={false}
      dragElastic={0.2}
      whileDrag={LIFT}
      onDrag={draggable ? (_, info) => onDragMove?.(id, clientPoint(info)) : undefined}
      onDragEnd={draggable ? (_, info) => onDrop?.(id, clientPoint(info)) : undefined}
      aria-roledescription={draggable ? t.drag : undefined}
    >
      <motion.div
        key={crashed && !reduced ? `crash-${crashKey}` : 'still'}
        animate={crashed && !reduced ? SHAKE : { x: 0, rotate: 0 }}
        transition={SHAKE_TRANSITION}
        className={
          staged ? 'rounded-[28%] outline-[3px] outline-offset-2 outline-amber-500 outline-dashed' : ''
        }
      >
        <VegIcon id={id} size={size} />
      </motion.div>
      {move && (
        <MoveBadge
          move={move}
          className={`-ml-2 border-2 border-paper py-0.5 shadow-sm ${CHIP_UNTIL[Math.min(crowd, 5)]}`}
        />
      )}
      {/* Dark ink on cream for contrast; the vegetable colour is only an accent border. */}
      <span
        className={`-ml-2.5 items-center gap-2 rounded-r-full border-2 border-l-0 bg-paper py-0.5 pr-2 pl-4 text-base leading-tight font-bold whitespace-nowrap text-ink shadow-sm ${
          NAME_FROM[Math.min(crowd, 5)]
        } hidden`}
        style={{ borderColor: veg.color }}
        aria-hidden
      >
        {vegName(id)}
        {move && <MoveBadge move={move} />}
      </span>
    </motion.div>
  )
})
