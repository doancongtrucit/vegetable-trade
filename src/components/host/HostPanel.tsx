'use client'

import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { BTN_WOOD } from '@/components/ui/styles'
import { Toast } from '@/components/ui/Toast'
import type { Dispatch } from 'react'
import { VEG_IDS, type VegRecord } from '@/game/vegetables'
import type { PadAction } from '@/lib/increment-pad'
import type { PlayerRow, RoomRow } from '@/server/store'
import type { HostBackend } from './backend'
import { ClaimHostDialog } from './ClaimHostDialog'
import { HostToolbar } from './HostToolbar'
import { IncrementPad } from './IncrementPad'
import { ManualPricesDialog } from './ManualPricesDialog'
import { PlayersDialog } from './PlayersDialog'
import { SettingsDialog } from './SettingsDialog'
import { SetupPanel } from './SetupPanel'
import { StartDialog } from './StartDialog'
import type { HostRunner } from './use-host-runner'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    becomeHost: 'Nhận quyền Host',
    gotHost: 'Đã nhận quyền Host',
    controls: 'Điều khiển Host',
    finished: 'Ván đã kết thúc. “Hoàn tác” để sửa vòng cuối, hoặc “Ván mới” để chơi lại.',
    newGameTitle: 'Ván mới?',
    newGameMessage:
      'Mọi loại rau về giá 0, vòng về 0 và số thẻ của mọi người về 0. Người chơi được giữ lại. Không hoàn tác được.',
    newGameConfirm: 'Bắt đầu ván mới',
  },
  en: {
    becomeHost: 'Become host',
    gotHost: 'You are now the host',
    controls: 'Host controls',
    finished: 'The game is over. “Undo” to fix the last round, or “New game” to play again.',
    newGameTitle: 'New game?',
    newGameMessage:
      'Every vegetable goes back to price 0, the round to 0 and everyone’s cards to 0. Players are kept. This cannot be undone.',
    newGameConfirm: 'Start new game',
  },
})

interface Props {
  room: RoomRow
  players: PlayerRow[]
  backend: HostBackend
  /** Shared with the board so drag & drop on the price track uses the same queue and toasts. */
  runner: HostRunner
  /** The round being entered (owned by HostBoard: drag & drop on the track sets it too). */
  increments: VegRecord
  dispatchIncrements: Dispatch<PadAction>
  /** "Lốc xoáy" for the round being entered (owned by HostBoard with the increments). */
  tornado: boolean
  onTornado: (on: boolean) => void
}

/**
 * Host controls under the price board. Only a device holding the host token sees them;
 * others get a small "Nhận quyền Host" button. Board updates arrive via realtime.
 */
export function HostPanel({
  room,
  players,
  backend,
  runner,
  increments,
  dispatchIncrements,
  tornado,
  onTornado,
}: Props) {
  const t = useTexts(T)
  const { run, pending, toast, showToast, dialog, setDialog } = runner
  const close = () => setDialog(null)

  if (!backend.isHost) {
    return (
      <div className="flex justify-end">
        <button type="button" className={`${BTN_WOOD} opacity-80`} onClick={() => setDialog('claim')}>
          {t.becomeHost}
        </button>
        {dialog === 'claim' && (
          <ClaimHostDialog
            claim={backend.claim}
            onClose={close}
            onClaimed={() => {
              close()
              showToast(t.gotHost)
            }}
          />
        )}
        <Toast msg={toast} />
      </div>
    )
  }

  return (
    <section className="wood-panel flex flex-col gap-2 p-2.5" aria-label={t.controls}>
      <HostToolbar
        status={room.status}
        playerCount={players.length}
        pending={pending}
        onUndo={() => void run({ type: 'undo', expectedVersion: room.version })}
        onOpen={setDialog}
        tornado={tornado}
        onTornado={onTornado}
      />

      {room.status === 'setup' && (
        <SetupPanel
          playerCount={players.length}
          pending={pending}
          onStart={() => setDialog('start')}
        />
      )}
      {room.status === 'playing' && (
        <IncrementPad
          prices={room.prices}
          crashTo={room.crash_to}
          market={room.market_mode}
          tornado={tornado}
          version={room.version}
          round={room.round + 1}
          inc={increments}
          dispatch={dispatchIncrements}
          pending={pending}
          onConfirm={(increments, expectedVersion) =>
            run({ type: 'confirmRound', increments, expectedVersion, tornado })
          }
        />
      )}
      {room.status === 'finished' && (
        <p className="px-1 py-2 text-lg font-semibold">
          {t.finished}
        </p>
      )}

      {dialog === 'start' && (
        <StartDialog players={players} pending={pending} run={run} onClose={close} />
      )}
      {dialog === 'manual' && (
        <ManualPricesDialog
          room={room}
          increments={increments}
          tornado={tornado}
          onStage={(next) => {
            for (const id of VEG_IDS) dispatchIncrements({ type: 'set', id, value: next[id] })
          }}
          pending={pending}
          run={(a) => run(a.type === 'manual' ? { ...a, expectedVersion: room.version } : a)}
          onClose={close}
        />
      )}
      {dialog === 'players' && (
        <PlayersDialog players={players} pending={pending} run={run} onClose={close} />
      )}
      {dialog === 'settings' && (
        <SettingsDialog
          crashTo={room.crash_to}
          pin={backend.getPin()}
          pending={pending}
          run={run}
          onClose={close}
        />
      )}
      {dialog === 'newGame' && (
        <ConfirmDialog
          title={t.newGameTitle}
          message={t.newGameMessage}
          confirmLabel={t.newGameConfirm}
          pending={pending}
          onClose={close}
          onConfirm={async () => {
            if ((await run({ type: 'newGame' })) === null) close()
          }}
        />
      )}
      <Toast msg={toast} />
    </section>
  )
}
