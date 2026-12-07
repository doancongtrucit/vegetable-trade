'use client'

import { useEffect, useRef, useState } from 'react'
import type { VegRecord } from '@/game/vegetables'
import type { PlayerRow } from '@/server/store'
import { updateMe } from './api'
import { createCountsSaver, pickCounts, type CountsSaver } from './counts-sync'
import { errorCode } from './host-ui'

const SAVE_DELAY_MS = 400

interface Handlers {
  /** The stored player is gone: token rejected (FORBIDDEN) or player deleted (NOT_FOUND). */
  onForbidden: () => void
  /** Any other save failure. */
  onError: () => void
}

/**
 * The current player's card counts with debounced saving. Local edits stay on screen until
 * saved; pending edits are flushed on unmount, pagehide and when the tab is hidden.
 * Mount with `key={playerId}` so state resets for a different player.
 */
export function useMyCounts(
  code: string,
  server: PlayerRow | undefined,
  handlers: Handlers,
): [VegRecord, (counts: VegRecord) => void] {
  const [local, setLocal] = useState<VegRecord | null>(null)
  const [saved, setSaved] = useState<PlayerRow | null>(null)
  const saverRef = useRef<CountsSaver<VegRecord> | null>(null)
  const handlersRef = useRef(handlers)
  useEffect(() => {
    handlersRef.current = handlers
  })

  useEffect(() => {
    let alive = true
    const saver = createCountsSaver((counts: VegRecord) => updateMe(code, { counts }), {
      onSaved: ({ player }, idle) => {
        if (!alive) return
        setSaved(player)
        if (idle) setLocal(null)
      },
      onError: (e, idle) => {
        if (!alive) return
        // FORBIDDEN: token rejected; NOT_FOUND: our player row was deleted by the host.
        const code = errorCode(e)
        if (code === 'FORBIDDEN' || code === 'NOT_FOUND') {
          setLocal(null)
          handlersRef.current.onForbidden()
          return
        }
        if (idle) setLocal(null) // show what the server really has
        handlersRef.current.onError()
      },
    }, SAVE_DELAY_MS)
    saverRef.current = saver
    const flush = () => saver.flush()
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') saver.flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      alive = false
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
      saver.flush()
      saverRef.current = null
    }
  }, [code])

  const counts = pickCounts(server, local, saved && saved.id === server?.id ? saved : null)
  const change = (next: VegRecord) => {
    setLocal(next)
    saverRef.current?.push(next)
  }
  return [counts, change]
}
