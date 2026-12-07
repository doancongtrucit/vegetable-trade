'use client'

import { useEffect } from 'react'
import { isSoundOn, setSoundOn, sfx } from '@/lib/sfx'

/** Sound on this device (on unless turned off in "Cài đặt"). Kept for existing callers. */
export const isCrashSoundOn = isSoundOn
export const setCrashSoundOn = setSoundOn

/** The crash sound, played even if sound is off (used as the settings preview). */
export function playCrashSound(): void {
  sfx.crash(true)
}

/**
 * Alert once per room update that crashed something: a sound on the board (if on), a buzz
 * on phones. `updateKey` is the room version; crashes are only reported for live updates.
 */
export function useCrashAlert(updateKey: number | null, crashed: boolean, kind: 'sound' | 'vibrate') {
  useEffect(() => {
    if (updateKey === null || !crashed) return
    if (kind === 'sound') {
      sfx.crash()
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([180, 80, 180])
    }
  }, [updateKey, crashed, kind])
}
