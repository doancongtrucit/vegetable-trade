'use client'

import { motion } from 'motion/react'
import { VegIcon } from '@/components/VegIcon'
import { VEGETABLES, type VegId } from '@/game/vegetables'

const SHAKE = { x: [0, -9, 9, -7, 7, -4, 4, 0], rotate: [0, -8, 8, -6, 6, 0, 0, 0] }
const SHAKE_TRANSITION = { duration: 0.45, ease: 'easeInOut' } as const
const SLIDE = { type: 'spring', stiffness: 170, damping: 20 } as const
const DROP = { type: 'spring', stiffness: 240, damping: 16, delay: 0.45 } as const

interface Props {
  id: VegId
  /** This token crashed in the latest round: shake, then drop. */
  crashed: boolean
  /** Changes per room update so a new crash replays the shake. */
  crashKey: number
  reduced: boolean
  /** Icon diameter: px or a CSS length (scales with the price row). */
  size: number | string
  /** Hide the name pill (crowded row); the icon keeps its accessible name. */
  compact?: boolean
}

/** A vegetable token on the price track; moves between rows via shared layoutId. */
export function VegToken({ id, crashed, crashKey, reduced, size, compact = false }: Props) {
  const veg = VEGETABLES[id]
  return (
    <motion.div
      layoutId={`veg-token-${id}`}
      layout="position"
      transition={{ layout: reduced ? { duration: 0 } : crashed ? DROP : SLIDE }}
      className="relative flex shrink-0 items-center"
      style={{ zIndex: crashed ? 20 : 10 }}
    >
      <motion.div
        key={crashed && !reduced ? `crash-${crashKey}` : 'still'}
        animate={crashed && !reduced ? SHAKE : { x: 0, rotate: 0 }}
        transition={SHAKE_TRANSITION}
      >
        <VegIcon id={id} size={size} />
      </motion.div>
      {!compact && (
        // Dark ink on cream for contrast; the vegetable colour is only an accent border.
        <span
          className="-ml-2.5 rounded-r-full border-2 border-l-0 bg-paper py-0.5 pr-3 pl-4 text-base leading-tight font-bold whitespace-nowrap text-ink shadow-sm"
          style={{ borderColor: veg.color }}
          aria-hidden
        >
          {veg.name}
        </span>
      )}
    </motion.div>
  )
}
