'use client'

import { useEffect } from 'react'

const SOUND_KEY = 'vs:sound'

/** Crash sound on this device (on unless turned off in "Cài đặt"). */
export function isCrashSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

export function setCrashSoundOn(on: boolean): void {
  try {
    if (on) window.localStorage.removeItem(SOUND_KEY)
    else window.localStorage.setItem(SOUND_KEY, 'off')
  } catch {
    // storage unavailable: the choice lasts until reload
  }
}

let ctx: AudioContext | null = null

/** A short falling "crash" tone, synthesized (no audio file). */
export function playCrashSound(): void {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return
  try {
    ctx ??= new AudioContext()
    // Browsers start audio suspended until a tap; the host has tapped by the time a round lands.
    if (ctx.state === 'suspended') void ctx.resume()
    const t = ctx.currentTime
    for (const [start, from, to] of [
      [0, 660, 330],
      [0.18, 440, 110],
    ] as const) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(from, t + start)
      osc.frequency.exponentialRampToValueAtTime(to, t + start + 0.35)
      gain.gain.setValueAtTime(0.0001, t + start)
      gain.gain.exponentialRampToValueAtTime(0.18, t + start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + start + 0.4)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t + start)
      osc.stop(t + start + 0.42)
    }
  } catch {
    // audio unavailable: the banner still shows
  }
}

/**
 * Alert once per room update that crashed something: a sound on the board (if on), a buzz
 * on phones. `updateKey` is the room version; crashes are only reported for live updates.
 */
export function useCrashAlert(updateKey: number | null, crashed: boolean, kind: 'sound' | 'vibrate') {
  useEffect(() => {
    if (updateKey === null || !crashed) return
    if (kind === 'sound') {
      if (isCrashSoundOn()) playCrashSound()
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([180, 80, 180])
    }
  }, [updateKey, crashed, kind])
}
