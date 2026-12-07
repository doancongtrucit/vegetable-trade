'use client'

import { type Dispatch, useRef } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { BTN_PRIMARY } from '@/components/ui/styles'
import { MAX_INCREMENT, type CrashTo } from '@/game/engine'
import { VEG_IDS, VEGETABLES, type VegRecord } from '@/game/vegetables'
import { hasIncrements, type PadAction, previewRound } from '@/lib/increment-pad'

interface Props {
  prices: VegRecord
  crashTo: CrashTo
  version: number
  /** 1-based number of the round being entered. */
  round: number
  /** The round being entered; dragging on the track sets it too. */
  inc: VegRecord
  dispatch: Dispatch<PadAction>
  pending: boolean
  /** Resolves to null on success or an error code. */
  onConfirm: (increments: VegRecord, expectedVersion: number) => Promise<string | null>
}

const RESET_ON = new Set([null, 'CONFLICT', 'WRONG_STATUS'])

/**
 * Tap each sold vegetable once per card (or drag it on the track); preview the new prices;
 * confirm the round.
 */
export function IncrementPad({
  prices,
  crashTo,
  version,
  round,
  inc,
  dispatch,
  pending,
  onConfirm,
}: Props) {
  const sending = useRef(false) // blocks a double tap before `pending` re-renders
  const preview = previewRound(prices, inc, crashTo)

  async function confirm() {
    if (sending.current || !hasIncrements(inc)) return
    sending.current = true
    try {
      const err = await onConfirm(inc, version)
      if (RESET_ON.has(err)) dispatch({ type: 'reset' })
    } finally {
      sending.current = false
    }
  }

  return (
    <div className="flex items-stretch gap-2">
      {VEG_IDS.map((id) => {
        const veg = VEGETABLES[id]
        const p = preview[id]
        const n = inc[id]
        return (
          <div key={id} className="relative flex min-w-0 flex-1 rounded-2xl bg-paper text-ink shadow-md">
            <button
              type="button"
              onClick={() => dispatch({ type: 'add', id })}
              disabled={pending || n >= MAX_INCREMENT}
              aria-label={`${veg.name} +1 (đã bấm ${n})`}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-l-2xl py-1.5 pl-2 text-left active:bg-black/5 disabled:opacity-60"
            >
              <VegIcon id={id} size={48} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-base leading-tight font-bold">{veg.name}</span>
                <span className="font-display text-2xl leading-tight font-extrabold whitespace-nowrap">
                  {p.from}
                  {n > 0 && (
                    <>
                      <span className="text-ink-soft"> → </span>
                      <span className={p.crashes > 0 ? 'text-crash' : 'text-green-800'}>{p.to}</span>
                    </>
                  )}
                </span>
                {p.crashes > 0 && (
                  <span className="w-fit rounded-md bg-crash px-1.5 text-sm leading-5 font-extrabold text-white">
                    sẽ sập!{p.crashes > 1 ? ` ×${p.crashes}` : ''}
                  </span>
                )}
              </span>
            </button>
            {n > 0 && (
              <span
                className="font-display absolute -top-2 left-9 flex h-8 min-w-8 items-center justify-center rounded-full border-2 border-white bg-ink px-1.5 text-lg leading-none font-extrabold text-paper shadow"
                aria-hidden
              >
                +{n}
              </span>
            )}
            <button
              type="button"
              onClick={() => dispatch({ type: 'remove', id })}
              disabled={pending || n === 0}
              aria-label={`Bớt ${veg.name}`}
              className="w-11 shrink-0 rounded-r-2xl border-l-2 border-paper-edge text-3xl font-extrabold active:bg-black/10 disabled:opacity-30"
            >
              −
            </button>
          </div>
        )
      })}
      <button
        type="button"
        className={`${BTN_PRIMARY} w-[168px] shrink-0 text-xl leading-tight`}
        disabled={pending || !hasIncrements(inc)}
        onClick={() => void confirm()}
      >
        {pending ? 'Đang gửi…' : `Xác nhận vòng ${round}`}
      </button>
    </div>
  )
}
