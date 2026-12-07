'use client'

import { QRCodeSVG } from 'qrcode.react'
import { useState, useSyncExternalStore } from 'react'

const noop = () => () => {}

/** Room code plus a QR of /r/<code>; tap to collapse/expand. */
export function JoinQr({ code }: { code: string }) {
  const [open, setOpen] = useState(true)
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
      aria-label={open ? 'Thu nhỏ mã QR' : 'Mở mã QR'}
      className="wood-panel flex w-full items-center gap-3 p-3 text-left"
    >
      {open && origin && (
        <span className="shrink-0 rounded-lg bg-white p-1.5">
          <QRCodeSVG value={url} size={112} marginSize={0} />
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold opacity-80">{open ? 'Quét để vào bàn' : 'Mã bàn'}</span>
        <span className="font-display text-[30px] leading-tight font-extrabold tracking-wider whitespace-nowrap">
          {code}
        </span>
        <span className="text-xs opacity-70">{open ? 'Chạm để thu nhỏ' : 'Chạm để hiện QR'}</span>
      </span>
    </button>
  )
}
