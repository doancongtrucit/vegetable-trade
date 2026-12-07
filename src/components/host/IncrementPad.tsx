'use client'

import { sfx } from '@/lib/sfx'
import { type Dispatch, useRef } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { BTN_PRIMARY } from '@/components/ui/styles'
import { MAX_INCREMENT, type CrashTo } from '@/game/engine'
import { VEG_IDS, type VegRecord } from '@/game/vegetables'
import { hasIncrements, type PadAction, previewRound } from '@/lib/increment-pad'
import { texts } from '@/i18n/lang'
import { useTexts, useVegName } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    card: (veg: string, from: number, to: number | null, crashes: number) =>
      `${veg}: ${from}${to !== null ? ` lên ${to}` : ''}${crashes > 0 ? ', sẽ sập' : ''}`,
    crash: 'SẬP',
    remove: (veg: string) => `Bớt ${veg}`,
    add: (veg: string, n: number) => `Thêm ${veg} (đã bấm ${n})`,
    sending: 'Đang gửi…',
    confirm: (round: number) => `Xác nhận vòng ${round}`,
    noCrash: '🌪️ không sập',
  },
  en: {
    card: (veg: string, from: number, to: number | null, crashes: number) =>
      `${veg}: ${from}${to !== null ? ` up to ${to}` : ''}${crashes > 0 ? ', will crash' : ''}`,
    crash: 'CRASH',
    remove: (veg: string) => `Remove ${veg}`,
    add: (veg: string, n: number) => `Add ${veg} (tapped ${n})`,
    sending: 'Sending…',
    confirm: (round: number) => `Confirm round ${round}`,
    noCrash: '🌪️ no crash',
  },
})

interface Props {
  prices: VegRecord
  crashTo: CrashTo
  /** "Biến động thị trường": the track skips 4. */
  market: boolean
  /** "Lốc xoáy" this round: nothing crashes. */
  tornado: boolean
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
 * Tap + once per sold card (or drag the vegetable on the track); preview the new prices;
 * confirm the round.
 */
export function IncrementPad({
  prices,
  crashTo,
  market,
  tornado,
  version,
  round,
  inc,
  dispatch,
  pending,
  onConfirm,
}: Props) {
  const t = useTexts(T)
  const vegName = useVegName()
  const sending = useRef(false) // blocks a double tap before `pending` re-renders
  const preview = previewRound(prices, inc, crashTo, { market, tornado })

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
    // One row on a tablet (compact under 1150px wide); on narrower screens the cards wrap (each keeps room for its buttons)
    // and the confirm button takes the rest of the last row.
    <div className="flex flex-wrap items-stretch gap-x-2 gap-y-3">
      {VEG_IDS.map((id) => {
        const p = preview[id]
        const n = inc[id]
        return (
          <div key={id} className="relative flex min-w-0 flex-[1_1_160px] rounded-2xl pad:flex-[1_1_176px] bg-paper text-ink shadow-md">
            {/* No name text (too narrow on a tablet): the card icon says which vegetable. */}
            <div
              className="flex min-w-0 flex-1 items-center gap-0.5 py-1.5 pl-1 pad:gap-1 pad:pl-1.5"
              role="group"
              aria-label={t.card(vegName(id), p.from, n > 0 ? p.to : null, p.crashes)}
            >
              <span className="relative shrink-0">
                <VegIcon id={id} size={40} />
                {p.crashes > 0 && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-md border border-white bg-crash px-1 text-[11px] leading-4 font-extrabold whitespace-nowrap text-white">
                    {t.crash}{p.crashes > 1 ? `×${p.crashes}` : ''}
                  </span>
                )}
              </span>
              <span
                className="font-display min-w-0 text-xl leading-none pad:text-2xl font-extrabold whitespace-nowrap"
                aria-hidden
              >
                {p.from}
                {n > 0 && (
                  <>
                    <span className="text-lg text-ink-soft">→</span>
                    <span className={p.crashes > 0 ? 'text-crash' : 'text-green-800'}>{p.to}</span>
                  </>
                )}
              </span>
            </div>
            {n > 0 && (
              <span
                className="font-display absolute -top-2 -left-1 flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-white bg-ink px-1 text-base leading-none font-extrabold text-paper shadow"
                aria-hidden
              >
                +{n}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                sfx.tick()
                dispatch({ type: 'remove', id })
              }}
              disabled={pending || n === 0}
              aria-label={t.remove(vegName(id))}
              className="min-h-11 w-10 shrink-0 border-l-2 border-paper-edge text-3xl font-extrabold active:bg-black/10 disabled:opacity-30"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.tick()
                dispatch({ type: 'add', id })
              }}
              disabled={pending || n >= MAX_INCREMENT}
              aria-label={t.add(vegName(id), n)}
              className="min-h-11 w-10 shrink-0 rounded-r-2xl pad:w-11 bg-green-700 text-3xl font-extrabold text-white active:bg-green-800 disabled:opacity-40"
            >
              +
            </button>
          </div>
        )
      })}
      <button
        type="button"
        className={`${BTN_PRIMARY} relative min-h-[60px] flex-[1_0_110px] text-lg leading-tight pad:flex-[1_0_168px] pad:text-xl`}
        disabled={pending || !hasIncrements(inc)}
        onClick={() => void confirm()}
      >
        {pending ? t.sending : t.confirm(round)}
        {tornado && !pending && (
          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-md border-2 border-white bg-amber-400 px-1.5 text-sm leading-4 font-extrabold whitespace-nowrap text-ink shadow">
            {t.noCrash}
          </span>
        )}
      </button>
    </div>
  )
}
