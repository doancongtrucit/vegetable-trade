'use client'

import { useEffect } from 'react'

/**
 * Keep the screen on while `active` (the tablet's price board during a game). The browser
 * drops the lock whenever the page is hidden, so it is asked for again on return. Does
 * nothing where the Screen Wake Lock API is missing or refused (e.g. not https).
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false

    const request = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) void next.release()
        else lock = next
      } catch {
        // refused (battery saver, not allowed): the screen may sleep as usual
      }
    }

    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      if (lock && !lock.released) void lock.release()
    }
  }, [active])
}
