'use client'

import { useCallback, useRef, useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useLang } from '@/i18n/LangProvider'
import { errorCode, hostErrorMessage } from '@/lib/host-ui'
import type { HostAction } from '@/server/room-service'
import type { HostBackend } from './backend'
import type { HostDialogKind } from './HostToolbar'

export type HostRunner = ReturnType<typeof useHostRunner>

/**
 * Host action queue shared by the host panel and the board (drag & drop): one action at a
 * time, errors toasted, and losing host rights closes any open dialog.
 */
export function useHostRunner(backend: HostBackend) {
  const { lang } = useLang()
  const [toast, showToast] = useToast()
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const [dialog, setDialog] = useState<HostDialogKind | 'claim' | null>(null)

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
        showToast(hostErrorMessage(code, lang))
        return code
      } finally {
        busy.current = false
        setPending(false)
      }
    },
    [backend, showToast, lang],
  )

  return { run, pending, toast, showToast, dialog, setDialog }
}
