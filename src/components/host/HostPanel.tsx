'use client'

import { useCallback, useRef, useState } from 'react'
import { JoinForm } from '@/components/player/JoinForm'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { BTN_WOOD } from '@/components/ui/styles'
import { Toast, useToast } from '@/components/ui/Toast'
import { errorCode, hostErrorMessage } from '@/lib/host-ui'
import type { HostAction } from '@/server/room-service'
import type { PlayerRow, RoomRow } from '@/server/store'
import type { HostBackend } from './backend'
import { ClaimHostDialog } from './ClaimHostDialog'
import { HostToolbar, type HostDialogKind } from './HostToolbar'
import { IncrementPad } from './IncrementPad'
import { ManualPricesDialog } from './ManualPricesDialog'
import { PlayersDialog } from './PlayersDialog'
import { SettingsDialog } from './SettingsDialog'
import { SetupPanel } from './SetupPanel'

interface Props {
  code: string
  room: RoomRow
  players: PlayerRow[]
  backend: HostBackend
}

/**
 * Host controls under the price board. Only a device holding the host token sees them;
 * others get a small "Nhận quyền Host" button. Board updates arrive via realtime.
 */
export function HostPanel({ code, room, players, backend }: Props) {
  const [toast, showToast] = useToast()
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const [dialog, setDialog] = useState<HostDialogKind | 'claim' | null>(null)
  const close = () => setDialog(null)

  /** Send one host action; resolves to null on success or the error code (already toasted). */
  const run = useCallback(
    async (action: HostAction): Promise<string | null> => {
      if (busy.current) return 'BUSY'
      busy.current = true
      setPending(true)
      try {
        await backend.send(action)
        return null
      } catch (e) {
        const code = errorCode(e)
        if (code === 'FORBIDDEN') {
          backend.dropHost() // someone claimed host elsewhere
          setDialog(null)
        }
        showToast(hostErrorMessage(code))
        return code
      } finally {
        busy.current = false
        setPending(false)
      }
    },
    [backend, showToast],
  )

  if (!backend.isHost) {
    return (
      <div className="flex justify-end">
        <button type="button" className={`${BTN_WOOD} opacity-80`} onClick={() => setDialog('claim')}>
          Nhận quyền Host
        </button>
        {dialog === 'claim' && (
          <ClaimHostDialog
            claim={backend.claim}
            onClose={close}
            onClaimed={() => {
              close()
              showToast('Đã nhận quyền Host')
            }}
          />
        )}
        <Toast msg={toast} />
      </div>
    )
  }

  return (
    <section className="wood-panel flex flex-col gap-2 p-2.5" aria-label="Điều khiển Host">
      <HostToolbar
        status={room.status}
        playerCount={players.length}
        pending={pending}
        onUndo={() => void run({ type: 'undo' })}
        onOpen={setDialog}
      />

      {room.status === 'setup' && <SetupPanel prices={room.prices} pending={pending} run={run} />}
      {room.status === 'playing' && (
        <IncrementPad
          prices={room.prices}
          crashTo={room.crash_to}
          version={room.version}
          pending={pending}
          onConfirm={(increments, expectedVersion) =>
            run({ type: 'confirmRound', increments, expectedVersion })
          }
        />
      )}
      {room.status === 'finished' && (
        <p className="px-1 py-2 text-lg font-semibold">
          Ván đã kết thúc. “Hoàn tác” để sửa vòng cuối, hoặc “Ván mới” để chơi lại.
        </p>
      )}

      {dialog === 'manual' && (
        <ManualPricesDialog room={room} pending={pending} run={run} onClose={close} />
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
          title="Ván mới?"
          message="Giá khởi đầu mới, vòng về 0 và số thẻ của mọi người về 0. Người chơi được giữ lại. Không hoàn tác được."
          confirmLabel="Bắt đầu ván mới"
          pending={pending}
          onClose={close}
          onConfirm={async () => {
            if ((await run({ type: 'newGame' })) === null) close()
          }}
        />
      )}
      {dialog === 'join' && (
        <Dialog title="Tôi cũng chơi" onClose={close} width="max-w-sm">
          <JoinForm
            code={code}
            join={backend.join}
            onJoined={(p) => {
              close()
              showToast(`Đã thêm ${p.name}`)
            }}
          />
        </Dialog>
      )}
      <Toast msg={toast} />
    </section>
  )
}
