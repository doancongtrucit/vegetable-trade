'use client'

import { motion } from 'motion/react'
import { VegIcon } from '@/components/VegIcon'
import { VEG_IDS, VEGETABLES } from '@/game/vegetables'
import { crashedVegs, diffPrices } from '@/lib/price-diff'
import type { RoomRow } from '@/server/store'

const FLASH_S = 1.5

/** Compact live price list (phone). Changed prices flash ▲/▼ (or "SẬP!") for ~1.5 s. */
export function MiniPriceList({ room, prevRoom }: { room: RoomRow; prevRoom: RoomRow | null }) {
  const diff = prevRoom ? diffPrices(prevRoom.prices, room.prices) : null
  const crashed = crashedVegs(prevRoom, room)

  return (
    <section className="paper-card px-3 pt-3 pb-2" aria-label="Giá hiện tại">
      <ul className="flex flex-col">
        {VEG_IDS.map((id) => {
          const change = diff?.[id] ?? 'same'
          const crash = crashed.includes(id)
          return (
            <li key={id} className="flex items-center gap-3 border-b border-paper-edge py-1.5 last:border-0">
              <VegIcon id={id} size={36} />
              <span className="min-w-0 flex-1 truncate text-lg font-bold">{VEGETABLES[id].name}</span>
              {change !== 'same' && (
                <motion.span
                  // new key per room version: the flash replays on every change
                  key={`${room.version}-${change}`}
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 0 }}
                  transition={{ delay: FLASH_S - 0.4, duration: 0.4 }}
                  className={
                    crash
                      ? 'rounded-md bg-crash px-1.5 text-sm font-extrabold text-white'
                      : `text-xl font-extrabold ${change === 'up' ? 'text-green-700' : 'text-crash'}`
                  }
                  aria-hidden
                >
                  {crash ? 'SẬP!' : change === 'up' ? '▲' : '▼'}
                </motion.span>
              )}
              <motion.span
                key={`p-${room.prices[id]}`}
                initial={change === 'same' ? false : { scale: 1.4 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 18 }}
                className="font-display w-8 text-right text-4xl leading-none font-extrabold tabular-nums"
                style={{ color: VEGETABLES[id].color, textShadow: '0 1px 0 rgb(59 42 26 / 0.5)' }}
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
