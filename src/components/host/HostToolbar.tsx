import { GearIcon, RestartIcon, SlidersIcon, UndoIcon, UsersIcon, WindIcon } from '@/components/ui/Icons'
import { BTN_AMBER, BTN_WOOD } from '@/components/ui/styles'
import type { RoomRow } from '@/server/store'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    undo: 'Hoàn tác',
    adjust: 'Chỉnh giá',
    players: (n: number) => `Người chơi (${n})`,
    settings: 'Cài đặt',
    newGame: 'Ván mới',
    tornado: 'Lốc xoáy',
    on: ': BẬT',
  },
  en: {
    undo: 'Undo',
    adjust: 'Adjust prices',
    players: (n: number) => `Players (${n})`,
    settings: 'Settings',
    newGame: 'New game',
    tornado: 'Tornado',
    on: ': ON',
  },
})

/** Tighter on phones so the actions sit two to a row next to the settings button. */
const NARROW = 'max-[479px]:gap-1.5 max-[479px]:px-2.5 max-[479px]:text-sm'
const BTN = `${BTN_WOOD} ${NARROW}`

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

/**
 * Secondary host actions; the round controls live in SetupPanel / IncrementPad. Settings sits
 * in its own column at the top-right of the host panel, where people look for it.
 */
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
    <div className="flex items-start gap-2">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <span className="mr-1 rounded-lg bg-amber-300 px-2.5 py-1 text-sm font-extrabold tracking-wide text-ink uppercase">
          Host
        </span>
        {started && (
          <button type="button" className={BTN} disabled={pending} onClick={onUndo}>
            <UndoIcon />
            {t.undo}
          </button>
        )}
        {started && (
          <button type="button" className={BTN} disabled={pending} onClick={() => onOpen('manual')}>
            <SlidersIcon />
            {t.adjust}
          </button>
        )}
        <button type="button" className={BTN} onClick={() => onOpen('players')}>
          <UsersIcon />
          {t.players(playerCount)}
        </button>
        {started && (
          <button type="button" className={BTN} disabled={pending} onClick={() => onOpen('newGame')}>
            <RestartIcon />
            {t.newGame}
          </button>
        )}
        {status === 'playing' && (
          <button
            type="button"
            aria-pressed={tornado}
            disabled={pending}
            onClick={() => onTornado(!tornado)}
            className={`${tornado ? BTN_AMBER : BTN_WOOD} ${NARROW} ml-auto`}
          >
            <WindIcon />
            {t.tornado}
            {tornado ? t.on : ''}
          </button>
        )}
      </div>
      {/* Own column: stays top-right however the other buttons wrap. Icon-only on phones. */}
      <button
        type="button"
        className={`${BTN_WOOD} shrink-0`}
        onClick={() => onOpen('settings')}
        aria-label={t.settings}
        title={t.settings}
      >
        <GearIcon />
        <span className="hidden min-[480px]:inline" aria-hidden>
          {t.settings}
        </span>
      </button>
    </div>
  )
}
