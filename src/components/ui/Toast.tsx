'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/** A fresh object per call, so the effects below re-run even for identical text. */
interface ToastMsg {
  text: string
}

const SHOW_MS = 3500

/** One transient message at a time; showing a new one restarts the timer. */
export function useToast(): [ToastMsg | null, (text: string) => void] {
  const [msg, setMsg] = useState<ToastMsg | null>(null)
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), SHOW_MS)
    return () => clearTimeout(t)
  }, [msg])
  const show = useCallback((text: string) => setMsg({ text }), [])
  return [msg, show]
}

/** Rendered as a manual popover so it sits in the top layer, above open modal dialogs. */
export function Toast({ msg }: { msg: ToastMsg | null }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof el.showPopover !== 'function') return
    if (el.matches(':popover-open')) el.hidePopover()
    if (msg) el.showPopover() // re-show so it lands above a dialog opened since
  }, [msg])

  return (
    <div
      ref={ref}
      popover="manual"
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-5 bottom-auto m-0 mx-auto w-fit max-w-[90vw] overflow-visible border-0 bg-transparent p-0"
    >
      {msg && (
        <div className="rounded-2xl border-2 border-paper-edge bg-paper px-6 py-3 text-xl font-bold text-ink shadow-2xl">
          {msg.text}
        </div>
      )}
    </div>
  )
}
