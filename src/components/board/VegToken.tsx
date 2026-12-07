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
  size: number
}

/** A vegetable token on the price track; moves between rows via shared layoutId. */
export function VegToken({ id, crashed, crashKey, reduced, size }: Props) {
  const veg = VEGETABLES[id]
  return (
    <motion.div
      layoutId={`veg-token-${id}`}
      layout="position"
      transition={{ layout: reduced ? { duration: 0 } : crashed ? DROP : SLIDE }}
      className="relative flex flex-col items-center"
      style={{ zIndex: crashed ? 20 : 10 }}
    >
      <motion.div
        key={crashed && !reduced ? `crash-${crashKey}` : 'still'}
        animate={crashed && !reduced ? SHAKE : { x: 0, rotate: 0 }}
        transition={SHAKE_TRANSITION}
      >
        <VegIcon id={id} size={size} />
      </motion.div>
      <span
        className="-mt-2 rounded-full px-2 text-[13px] font-bold leading-5 whitespace-nowrap text-white shadow"
        style={{ background: veg.color, border: '2px solid rgb(255 255 255 / 0.8)' }}
      >
        {veg.name}
      </span>
    </motion.div>
  )
}
