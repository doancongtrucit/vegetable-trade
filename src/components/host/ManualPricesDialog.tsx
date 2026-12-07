'use client'

import { useState } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { Dialog } from '@/components/ui/Dialog'
import { Stepper } from '@/components/ui/Stepper'
import { BTN_PAPER, BTN_PRIMARY } from '@/components/ui/styles'
import { MAX_PRICE, MIN_PRICE } from '@/game/engine'
import { VEG_IDS, VEGETABLES, type VegRecord } from '@/game/vegetables'
import type { HostAction } from '@/server/room-service'
import type { RoomRow } from '@/server/store'

interface Props {
  room: RoomRow
  pending: boolean
  run: (action: HostAction) => Promise<string | null>
  onClose: () => void
}

/** Set any price by hand. In setup this edits the start; later it is an undoable event. */
export function ManualPricesDialog({ room, pending, run, onClose }: Props) {
  const [draft, setDraft] = useState<VegRecord>(room.prices)
  const changed = VEG_IDS.some((id) => draft[id] !== room.prices[id])

  async function save() {
    const action: HostAction =
      room.status === 'setup'
        ? { type: 'setPrices', prices: draft }
        : { type: 'manual', prices: draft }
    if ((await run(action)) === null) onClose()
  }

  return (
    <Dialog title="Chỉnh giá" onClose={onClose}>
      <ul className="flex flex-col gap-2">
        {VEG_IDS.map((id) => (
          <li key={id} className="flex items-center gap-3 rounded-xl bg-white/60 px-3 py-2">
            <VegIcon id={id} size={44} />
            <span className="flex-1 text-xl font-bold">{VEGETABLES[id].name}</span>
            {draft[id] !== room.prices[id] && (
              <span className="text-base text-ink-soft">đang {room.prices[id]}</span>
            )}
            <Stepper
              value={draft[id]}
              min={MIN_PRICE}
              max={MAX_PRICE}
              label={`giá ${VEGETABLES[id].name}`}
              onChange={(v) => setDraft((d) => ({ ...d, [id]: v }))}
            />
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className={BTN_PAPER} onClick={onClose}>
          Huỷ
        </button>
        <button
          type="button"
          className={BTN_PRIMARY}
          disabled={pending || !changed}
          onClick={() => void save()}
        >
          Lưu giá
        </button>
      </div>
    </Dialog>
  )
}
