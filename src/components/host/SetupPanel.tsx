'use client'

import { VegIcon } from '@/components/VegIcon'
import { BTN_PRIMARY, BTN_WOOD } from '@/components/ui/styles'
import { VEG_IDS, VEGETABLES, type VegRecord } from '@/game/vegetables'
import type { HostAction } from '@/server/room-service'
import { cyclePrice } from '@/lib/host-ui'

interface Props {
  prices: VegRecord
  pending: boolean
  run: (action: HostAction) => Promise<string | null>
}

/** Before the game: starting prices (tap a vegetable to change), reroll, start. */
export function SetupPanel({ prices, pending, run }: Props) {
  return (
    <div className="flex items-stretch gap-2">
      {VEG_IDS.map((id) => (
        <button
          key={id}
          type="button"
          disabled={pending}
          onClick={() => void run({ type: 'setPrices', prices: cyclePrice(prices, id) })}
          aria-label={`${VEGETABLES[id].name}: giá ${prices[id]}, chạm để tăng`}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-paper px-2 py-1.5 text-ink shadow-md active:scale-95 disabled:opacity-60"
        >
          <VegIcon id={id} size={40} />
          <span className="truncate text-base font-bold">{VEGETABLES[id].name}</span>
          <span className="font-display ml-auto text-4xl leading-none font-extrabold">{prices[id]}</span>
        </button>
      ))}
      <button
        type="button"
        className={`${BTN_WOOD} shrink-0`}
        disabled={pending}
        onClick={() => void run({ type: 'reroll' })}
      >
        Xáo lại
      </button>
      <button
        type="button"
        className={`${BTN_PRIMARY} w-[132px] shrink-0 text-xl`}
        disabled={pending}
        onClick={() => void run({ type: 'start' })}
      >
        Bắt đầu
      </button>
    </div>
  )
}
