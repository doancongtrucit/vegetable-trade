'use client'

import { useState } from 'react'
import { VegIcon } from '@/components/VegIcon'
import { Stepper } from '@/components/ui/Stepper'
import { BTN_DANGER, BTN_PAPER, BTN_PRIMARY, INPUT } from '@/components/ui/styles'
import { VEG_IDS, type VegRecord } from '@/game/vegetables'
import { MAX_CARD_COUNT, MAX_NAME } from '@/lib/host-ui'
import type { HostAction } from '@/server/room-service'
import type { PlayerRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts, useVegName } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    nameOf: (name: string) => `Tên người chơi ${name}`,
    save: 'Lưu',
    reallyDelete: 'Xoá thật',
    cancel: 'Huỷ',
    delete: 'Xoá',
    cards: (veg: string, name: string) => `thẻ ${veg} của ${name}`,
  },
  en: {
    nameOf: (name: string) => `Player name ${name}`,
    save: 'Save',
    reallyDelete: 'Delete',
    cancel: 'Cancel',
    delete: 'Remove',
    cards: (veg: string, name: string) => `${name}’s ${veg} cards`,
  },
})

interface Props {
  player: PlayerRow
  pending: boolean
  run: (action: HostAction) => Promise<string | null>
}

/** One player in the host's Players dialog: rename, edit card counts, delete (2-step). */
export function PlayerEditor({ player, pending, run }: Props) {
  const t = useTexts(T)
  const vegName = useVegName()
  const [name, setName] = useState(player.name)
  const [counts, setCounts] = useState<VegRecord>(player.counts)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const clean = name.trim()
  const nameChanged = clean !== player.name
  const countsChanged = VEG_IDS.some((id) => counts[id] !== player.counts[id])
  const nameValid = clean.length >= 1 && clean.length <= MAX_NAME

  function save() {
    void run({
      type: 'updatePlayer',
      playerId: player.id,
      ...(nameChanged ? { name: clean } : {}),
      ...(countsChanged ? { counts } : {}),
    })
  }

  return (
    <li className="flex flex-col gap-2 rounded-xl bg-white/60 p-3">
      <div className="flex items-center gap-2">
        <input
          className={`${INPUT} min-w-0 flex-1 font-bold`}
          value={name}
          maxLength={MAX_NAME}
          aria-label={t.nameOf(player.name)}
          onChange={(e) => setName(e.target.value)}
        />
        {(nameChanged || countsChanged) && (
          <button
            type="button"
            className={BTN_PRIMARY}
            disabled={pending || !nameValid}
            onClick={save}
          >
            {t.save}
          </button>
        )}
        {confirmDelete ? (
          <>
            <button
              type="button"
              className={BTN_DANGER}
              disabled={pending}
              onClick={() => void run({ type: 'deletePlayer', playerId: player.id })}
            >
              {t.reallyDelete}
            </button>
            <button type="button" className={BTN_PAPER} onClick={() => setConfirmDelete(false)}>
              {t.cancel}
            </button>
          </>
        ) : (
          <button type="button" className={BTN_PAPER} onClick={() => setConfirmDelete(true)}>
            {t.delete}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-2">
        {VEG_IDS.map((id) => (
          <div key={id} className="flex items-center gap-1">
            <VegIcon id={id} size={34} />
            <Stepper
              value={counts[id]}
              min={0}
              max={MAX_CARD_COUNT}
              label={t.cards(vegName(id), player.name)}
              onChange={(v) => setCounts((c) => ({ ...c, [id]: v }))}
            />
          </div>
        ))}
      </div>
    </li>
  )
}
