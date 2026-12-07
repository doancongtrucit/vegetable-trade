'use client'

import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Stepper } from '@/components/ui/Stepper'
import { BTN_PAPER, BTN_PRIMARY } from '@/components/ui/styles'
import { MAX_ROUNDS, MIN_ROUNDS } from '@/game/engine'
import { defaultRounds, movePlayer } from '@/lib/turns'
import type { HostAction } from '@/server/room-service'
import type { PlayerRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    title: 'Bắt đầu ván',
    intro: 'Mọi loại rau bắt đầu ở giá 0.',
    playerCount: 'Số người chơi',
    playerCountLabel: 'số người chơi',
    market: 'Biến động thị trường',
    marketHint: 'Bỏ giá 4: giá 3 lên thẳng 5.',
    on: 'Bật',
    off: 'Tắt',
    order: 'Thứ tự đi trước',
    empty: 'Chưa có ai vào bàn. Bạn vẫn có thể bắt đầu; bảng sẽ chỉ hiện số vòng.',
    leads: (rounds: string) => `Đi trước vòng ${rounds}`,
    leadsNone: 'Không đi trước vòng nào',
    moveUp: (name: string | undefined) => `Đưa ${name} lên`,
    moveDown: (name: string | undefined) => `Đưa ${name} xuống`,
    cancel: 'Huỷ',
    start: 'Bắt đầu',
  },
  en: {
    title: 'Start the game',
    intro: 'Every vegetable starts at price 0.',
    playerCount: 'Number of players',
    playerCountLabel: 'number of players',
    market: 'Market volatility',
    marketHint: 'No price 4: 3 goes straight to 5.',
    on: 'On',
    off: 'Off',
    order: 'First-player order',
    empty: 'Nobody has joined yet. You can still start; the board will only show the round number.',
    leads: (rounds: string) => `Leads round ${rounds}`,
    leadsNone: 'Leads no round',
    moveUp: (name: string | undefined) => `Move ${name} up`,
    moveDown: (name: string | undefined) => `Move ${name} down`,
    cancel: 'Cancel',
    start: 'Start',
  },
})

interface Props {
  players: PlayerRow[]
  pending: boolean
  run: (action: HostAction) => Promise<string | null>
  onClose: () => void
}

const ARROW =
  'flex size-10 items-center justify-center rounded-full border-2 border-paper-edge bg-white text-lg font-extrabold active:scale-90 disabled:opacity-30'

/**
 * Asked at every start: the number of players (one round each, so it is the number of rounds)
 * and who goes first.
 */
export function StartDialog({ players, pending, run, onClose }: Props) {
  const t = useTexts(T)
  const [rounds, setRounds] = useState(defaultRounds(players.length))
  const [order, setOrder] = useState(players.map((p) => p.id))
  const [market, setMarket] = useState(false)
  const byId = new Map(players.map((p) => [p.id, p]))
  // Players who left drop out; players who joined while the dialog was open go last.
  const ids = [
    ...order.filter((id) => byId.has(id)),
    ...players.map((p) => p.id).filter((id) => !order.includes(id)),
  ]

  /** Rounds this player leads (1-based), e.g. "1, 5". */
  const leads = (i: number) =>
    Array.from({ length: rounds }, (_, r) => r + 1)
      .filter((r) => (r - 1) % ids.length === i)
      .join(', ')

  async function start() {
    const action = { type: 'start', totalRounds: rounds, turnOrder: ids, marketMode: market } as const
    if ((await run(action)) === null) onClose()
  }

  return (
    <Dialog title={t.title} onClose={onClose}>
      <p className="mb-4 text-base text-ink-soft">{t.intro}</p>

      <section className="mb-5 flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2">
        <div className="flex-1">
          <h3 className="text-xl font-bold">{t.playerCount}</h3>
        </div>
        <Stepper
          value={rounds}
          min={MIN_ROUNDS}
          max={MAX_ROUNDS}
          label={t.playerCountLabel}
          onChange={setRounds}
        />
      </section>

      <section className="mb-5 flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2">
        <div className="flex-1">
          <h3 className="text-xl font-bold">{t.market}</h3>
          <p className="text-sm text-ink-soft">{t.marketHint}</p>
        </div>
        <div className="flex gap-1.5" role="group" aria-label={t.market}>
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={market === v}
              onClick={() => setMarket(v)}
              className={`rounded-xl border-2 px-4 py-2 text-lg font-bold ${
                market === v ? 'border-green-700 bg-green-700 text-white' : 'border-paper-edge bg-white text-ink'
              }`}
            >
              {v ? t.on : t.off}
            </button>
          ))}
        </div>
      </section>

      <h3 className="mb-2 text-xl font-bold">{t.order}</h3>
      {ids.length === 0 ? (
        <p className="rounded-xl bg-white/60 px-3 py-3 text-ink-soft">
          {t.empty}
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {ids.map((id, i) => {
            const name = byId.get(id)?.name
            const led = leads(i)
            return (
              <li key={id} className="flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2">
                <span className="font-display w-7 text-center text-2xl font-extrabold text-ink-soft">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xl font-bold">{name}</span>
                  <span className="text-sm text-ink-soft">
                    {led ? t.leads(led) : t.leadsNone}
                  </span>
                </span>
                <button
                  type="button"
                  className={ARROW}
                  aria-label={t.moveUp(name)}
                  disabled={i === 0}
                  onClick={() => setOrder(movePlayer(ids, id, -1))}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={ARROW}
                  aria-label={t.moveDown(name)}
                  disabled={i === ids.length - 1}
                  onClick={() => setOrder(movePlayer(ids, id, 1))}
                >
                  ↓
                </button>
              </li>
            )
          })}
        </ol>
      )}

      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className={BTN_PAPER} onClick={onClose}>
          {t.cancel}
        </button>
        <button
          type="button"
          className={`${BTN_PRIMARY} text-xl`}
          disabled={pending}
          onClick={() => void start()}
        >
          {t.start}
        </button>
      </div>
    </Dialog>
  )
}
