import { BTN_WOOD } from '@/components/ui/styles'
import type { RoomRow } from '@/server/store'

export type HostDialogKind = 'manual' | 'players' | 'settings' | 'newGame' | 'join'

interface Props {
  status: RoomRow['status']
  playerCount: number
  pending: boolean
  onUndo: () => void
  onOpen: (kind: HostDialogKind) => void
}

/** Secondary host actions; the round controls live in SetupPanel / IncrementPad. */
export function HostToolbar({ status, playerCount, pending, onUndo, onOpen }: Props) {
  const started = status !== 'setup'
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 rounded-lg bg-amber-300 px-2.5 py-1 text-sm font-extrabold tracking-wide text-ink uppercase">
        Host
      </span>
      {started && (
        <button type="button" className={BTN_WOOD} disabled={pending} onClick={onUndo}>
          ↶ Hoàn tác
        </button>
      )}
      <button type="button" className={BTN_WOOD} disabled={pending} onClick={() => onOpen('manual')}>
        Chỉnh giá
      </button>
      <button type="button" className={BTN_WOOD} onClick={() => onOpen('players')}>
        Người chơi ({playerCount})
      </button>
      <button type="button" className={BTN_WOOD} onClick={() => onOpen('settings')}>
        Cài đặt
      </button>
      {started && (
        <button type="button" className={BTN_WOOD} disabled={pending} onClick={() => onOpen('newGame')}>
          Ván mới
        </button>
      )}
      {!started && (
        <span className="px-2 text-base font-semibold opacity-90">Chạm rau bên dưới để đổi giá khởi đầu</span>
      )}
      <button type="button" className={`${BTN_WOOD} ml-auto`} onClick={() => onOpen('join')}>
        Tôi cũng chơi
      </button>
    </div>
  )
}
