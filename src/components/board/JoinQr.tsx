'use client'

import { QRCodeSVG } from 'qrcode.react'
import { useState, useSyncExternalStore } from 'react'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    shrink: 'Thu nhỏ mã QR',
    open: 'Mở mã QR',
    scan: 'Quét để vào bàn',
    code: 'Mã bàn',
    tapShrink: 'Chạm để thu nhỏ',
    tapShow: 'Chạm để hiện QR',
  },
  en: {
    shrink: 'Shrink QR code',
    open: 'Show QR code',
    scan: 'Scan to join',
    code: 'Table code',
    tapShrink: 'Tap to shrink',
    tapShow: 'Tap to show QR',
  },
})

const noop = () => () => {}

/**
 * Room code plus a QR of /r/<code>; tap to collapse/expand. `compact` (during play): players
 * have joined, so the QR folds away (the code stays, a tap brings the QR back) and the chart
 * and leaderboard below get the room.
 */
export function JoinQr({ code, compact = false }: { code: string; compact?: boolean }) {
  const t = useTexts(T)
  const [open, setOpen] = useState(!compact)
  // Follow the game phase (setup → play folds it, a new game opens it); taps still toggle.
  const [phase, setPhase] = useState(compact)
  if (phase !== compact) {
    setPhase(compact)
    setOpen(!compact)
  }
  // window.location only exists on the client; '' during SSR.
  const origin = useSyncExternalStore(
    noop,
    () => window.location.origin,
    () => '',
  )
  const url = `${origin}/r/${encodeURIComponent(code)}`

  return (
    <button
      type="button"
      onClick={() => setOpen((o) => !o)}
      aria-expanded={open}
      aria-label={open ? t.shrink : t.open}
      className={`wood-panel flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 text-left fit:flex-nowrap ${compact ? 'p-2' : 'p-3'}`}
    >
      {open && origin && (
        <span className="shrink-0 rounded-lg bg-white p-1.5">
          <QRCodeSVG value={url} size={compact ? 72 : 112} marginSize={0} />
        </span>
      )}
      <span className="flex shrink-0 flex-col fit:min-w-0 fit:shrink">
        <span className="text-sm font-semibold opacity-80">{open ? t.scan : t.code}</span>
        <span className="font-display text-[30px] leading-tight font-extrabold tracking-wider whitespace-nowrap">
          {code}
        </span>
        <span className="text-xs opacity-70">{open ? t.tapShrink : t.tapShow}</span>
      </span>
    </button>
  )
}
