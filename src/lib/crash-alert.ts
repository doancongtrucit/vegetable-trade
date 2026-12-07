'use client'

import { useEffect } from 'react'

/**
 * Buzz phones once per room update that crashed something. `version` is the room version;
 * crashes are only reported for live updates (null = not live yet).
 */
export function useCrashVibration(version: number | null, crashed: boolean) {
  useEffect(() => {
    if (version === null || !crashed) return
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([180, 80, 180])
    }
  }, [version, crashed])
}
