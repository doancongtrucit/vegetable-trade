import { BTN_WOOD } from '@/components/ui/styles'
import type { RoomRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    undo: '↶ Hoàn tác',
    adjust: 'Chỉnh giá',
    players: (n: number) => `Người chơi (${n})`,
    settings: 'Cài đặt',
    newGame: 'Ván mới',
    tornado: '🌪️ Lốc xoáy',
    on: ': BẬT',
  },
  en: {
    undo: '↶ Undo',
    adjust: 'Adjust prices',
    players: (n: number) => `Players (${n})`,
    settings: 'Settings',
    newGame: 'New game',
    tornado: '🌪️ Tornado',
    on: ': ON',
  },
})

export type HostDialogKind = 'start' | 'manual' | 'players' | 'settings' | 'newGame'

interface Props {
  status: RoomRow['status']
  playerCount: number
  pending: boolean
  onUndo: () => void
  onOpen: (kind: HostDialogKind) => void
  /** "Lốc xoáy" for the round being entered (shown while playing). */
  tornado: boolean
  onTornado: (on: boolean) => void
}

/** Secondary host actions; the round controls live in SetupPanel / IncrementPad. */
export function HostToolbar({
  status,
  playerCount,
  pending,
  onUndo,
  onOpen,
  tornado,
  onTornado,
}: Props) {
  const t = useTexts(T)
  const started = status !== 'setup'
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 rounded-lg bg-amber-300 px-2.5 py-1 text-sm font-extrabold tracking-wide text-ink uppercase">
        Host
      </span>
      {started && (
        <button type="button" className={BTN_WOOD} disabled={pending} onClick={onUndo}>
          {t.undo}
        </button>
      )}
      {started && (
        <button type="button" className={BTN_WOOD} disabled={pending} onClick={() => onOpen('manual')}>
          {t.adjust}
        </button>
      )}
      <button type="button" className={BTN_WOOD} onClick={() => onOpen('players')}>
        {t.players(playerCount)}
      </button>
      <button type="button" className={BTN_WOOD} onClick={() => onOpen('settings')}>
        {t.settings}
      </button>
      {started && (
        <button type="button" className={BTN_WOOD} disabled={pending} onClick={() => onOpen('newGame')}>
          {t.newGame}
        </button>
      )}
      {status === 'playing' && (
        <button
          type="button"
          aria-pressed={tornado}
          disabled={pending}
          onClick={() => onTornado(!tornado)}
          className={
            tornado
              ? 'ml-auto rounded-xl border-2 border-amber-200 bg-amber-400 px-3.5 py-1.5 text-lg font-extrabold text-ink shadow-md active:scale-95 disabled:opacity-50'
              : `${BTN_WOOD} ml-auto`
          }
        >
          {t.tornado}
          {tornado ? t.on : ''}
        </button>
      )}
    </div>
  )
}
