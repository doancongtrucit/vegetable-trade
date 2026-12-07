'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: { close: 'Đóng' },
  en: { close: 'Close' },
})

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
  /** Tailwind max-width class for the panel. */
  width?: string
}

/** Modal on the native <dialog> (focus trap + Esc for free). Mount it to open it. */
export function Dialog({ title, onClose, children, width = 'max-w-lg' }: Props) {
  const t = useTexts(T)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        // Padding lives on the inner div, so only a backdrop tap targets the <dialog> itself.
        if (e.target === ref.current) onClose()
      }}
      className={`paper-card m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${width} overflow-y-auto p-0 text-ink backdrop:bg-black/55`}
    >
      <div className="p-6">
        <div className="mb-4 flex items-start gap-3">
          <h2 className="font-display flex-1 text-3xl leading-tight font-extrabold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-2xl font-bold hover:bg-black/10"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
