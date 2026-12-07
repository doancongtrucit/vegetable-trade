import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'
import type { RoomStatus } from '@/lib/use-room'

const T = texts({
  vi: { reconnecting: 'Đang kết nối lại…', connected: 'Đã kết nối' },
  en: { reconnecting: 'Reconnecting…', connected: 'Connected' },
})

/** Green when live; pulsing amber with a label while reconnecting. */
export function ConnectionDot({ status }: { status: RoomStatus }) {
  const t = useTexts(T)
  const reconnecting = status === 'reconnecting'
  return (
    <div className="flex items-center gap-2 text-sm font-semibold text-paper" role="status">
      <span
        className={`size-3.5 rounded-full ${reconnecting ? 'animate-pulse bg-amber-400 motion-reduce:animate-none' : 'bg-green-400'}`}
        style={{ boxShadow: '0 0 0 3px rgb(0 0 0 / 0.25)' }}
        aria-hidden
      />
      {reconnecting ? <span>{t.reconnecting}</span> : <span className="sr-only">{t.connected}</span>}
    </div>
  )
}
