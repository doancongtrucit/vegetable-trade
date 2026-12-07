'use client'

import { useState } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { Dialog } from '@/components/ui/Dialog'
import { Stepper } from '@/components/ui/Stepper'
import { BTN_PAPER, BTN_PRIMARY } from '@/components/ui/styles'
import { MAX_INCREMENT, MAX_PRICE, MIN_PRICE, priceLevels } from '@/game/engine'
import { VEG_IDS, type VegRecord } from '@/game/vegetables'
import { padReducer, previewRound } from '@/lib/increment-pad'
import type { HostAction } from '@/server/room-service'
import type { RoomRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts, useVegName } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    title: 'Chỉnh giá',
    intro: (round: number, tornado: boolean, maxPrice: number, crashTo: number) =>
      `Giá sau vòng ${round}. ${
        tornado
          ? `Vòng có lốc xoáy: giá ${maxPrice} đứng yên, không sập.`
          : `Quá ${maxPrice} là sập về ${crashTo}.`
      } Bấm “Xác nhận vòng ${round}” để chốt.`,
    from: 'từ',
    crash: 'sập',
    priceOf: (veg: string) => `giá ${veg}`,
    cancel: 'Huỷ',
    done: 'Xong',
    now: 'đang',
    save: 'Lưu giá',
  },
  en: {
    title: 'Adjust prices',
    intro: (round: number, tornado: boolean, maxPrice: number, crashTo: number) =>
      `Prices after round ${round}. ${
        tornado
          ? `Tornado round: price ${maxPrice} stays, no crash.`
          : `Above ${maxPrice} it crashes to ${crashTo}.`
      } Tap “Confirm round ${round}” to lock it in.`,
    from: 'from',
    crash: 'crash',
    priceOf: (veg: string) => `${veg} price`,
    cancel: 'Cancel',
    done: 'Done',
    now: 'now',
    save: 'Save prices',
  },
})

interface Props {
  room: RoomRow
  /** The round being entered (+1 steps per vegetable), shared with the board and the pad. */
  increments: VegRecord
  /** "Lốc xoáy" this round: + at the ceiling stays there instead of crashing. */
  tornado: boolean
  /** Playing: replace the round being entered (sent with "Xác nhận vòng"). */
  onStage: (increments: VegRecord) => void
  pending: boolean
  run: (action: HostAction) => Promise<string | null>
  onClose: () => void
}

/**
 * Set prices by hand. While playing it edits the round being entered, so it starts from what
 * the board shows: + raises the price one step (at the ceiling it crashes), − takes a step
 * back. After the game it is an undoable edit of the prices themselves.
 */
export function ManualPricesDialog(props: Props) {
  return props.room.status === 'playing' ? <RoundPrices {...props} /> : <FinalPrices {...props} />
}

function RoundPrices({ room, increments, tornado, onStage, onClose }: Props) {
  const t = useTexts(T)
  const vegName = useVegName()
  const [draft, setDraft] = useState<VegRecord>(increments)
  const preview = previewRound(room.prices, draft, room.crash_to, {
    market: room.market_mode,
    tornado,
  })
  const changed = VEG_IDS.some((id) => draft[id] !== increments[id])
  const round = room.round + 1

  return (
    <Dialog title={t.title} onClose={onClose}>
      <p className="mb-3 text-base text-ink-soft">
        {t.intro(round, tornado, MAX_PRICE, room.crash_to)}
      </p>
      <ul className="flex flex-col gap-2">
        {VEG_IDS.map((id) => {
          const p = preview[id]
          const n = draft[id]
          return (
            <li key={id} className="flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2">
              <VegIcon id={id} size={44} />
              <span className="flex-1 text-xl font-bold">{vegName(id)}</span>
              {n > 0 && (
                <span className="flex items-center gap-1.5 text-base text-ink-soft">
                  {t.from} {p.from} · +{n}
                  {p.crashes > 0 && (
                    <span className="rounded-md bg-crash px-1.5 text-sm leading-5 font-extrabold text-white">
                      {t.crash}
                    </span>
                  )}
                </span>
              )}
              <Stepper
                value={p.to}
                min={MIN_PRICE}
                max={MAX_PRICE}
                label={t.priceOf(vegName(id))}
                onChange={() => {}}
                canStep={(d) =>
                  d === 1 ? n < MAX_INCREMENT && !(tornado && p.to === MAX_PRICE) : n > 0
                }
                onStep={(d) =>
                  setDraft((cur) => padReducer(cur, { type: d === 1 ? 'add' : 'remove', id }))
                }
              />
            </li>
          )
        })}
      </ul>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className={BTN_PAPER} onClick={onClose}>
          {t.cancel}
        </button>
        <button
          type="button"
          className={BTN_PRIMARY}
          disabled={!changed}
          onClick={() => {
            onStage(draft)
            onClose()
          }}
        >
          {t.done}
        </button>
      </div>
    </Dialog>
  )
}

function FinalPrices({ room, pending, run, onClose }: Props) {
  const t = useTexts(T)
  const vegName = useVegName()
  const [draft, setDraft] = useState<VegRecord>(room.prices)
  const changed = VEG_IDS.some((id) => draft[id] !== room.prices[id])
  // Step along the track: in market mode 3 ↔ 5 (no 4).
  const levels = priceLevels(room.market_mode)
  const stepLevel = (v: number, d: 1 | -1) => levels[levels.indexOf(v) + d]

  async function save() {
    if ((await run({ type: 'manual', prices: draft })) === null) onClose()
  }

  return (
    <Dialog title={t.title} onClose={onClose}>
      <ul className="flex flex-col gap-2">
        {VEG_IDS.map((id) => (
          <li key={id} className="flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2">
            <VegIcon id={id} size={44} />
            <span className="flex-1 text-xl font-bold">{vegName(id)}</span>
            {draft[id] !== room.prices[id] && (
              <span className="text-base text-ink-soft">{t.now} {room.prices[id]}</span>
            )}
            <Stepper
              value={draft[id]}
              min={MIN_PRICE}
              max={MAX_PRICE}
              label={t.priceOf(vegName(id))}
              onChange={(v) => setDraft((d) => ({ ...d, [id]: v }))}
              canStep={(d) => stepLevel(draft[id], d) !== undefined}
              onStep={(d) => setDraft((cur) => ({ ...cur, [id]: stepLevel(cur[id], d) ?? cur[id] }))}
            />
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className={BTN_PAPER} onClick={onClose}>
          {t.cancel}
        </button>
        <button
          type="button"
          className={BTN_PRIMARY}
          disabled={pending || !changed}
          onClick={() => void save()}
        >
          {t.save}
        </button>
      </div>
    </Dialog>
  )
}
