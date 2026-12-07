'use client'

/**
 * Game sound effects, synthesized with Web Audio (no audio files to load).
 * All of them respect the device's sound switch in "Cài đặt" (see crash-alert.ts).
 */

const SOUND_KEY = 'vs:sound'

export function isSoundOn(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

export function setSoundOn(on: boolean): void {
  try {
    if (on) window.localStorage.removeItem(SOUND_KEY)
    else window.localStorage.setItem(SOUND_KEY, 'off')
  } catch {
    // storage unavailable: the choice lasts until reload
  }
}

let ctx: AudioContext | null = null
let master: GainNode | null = null

function audio(): { ac: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  try {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = 0.55
      master.connect(ctx.destination)
    }
    // Browsers start audio suspended until a tap; resume on every call (cheap when running).
    if (ctx.state === 'suspended') void ctx.resume()
    return { ac: ctx, out: master! }
  } catch {
    return null
  }
}

type Wave = OscillatorType

/** One enveloped note. `to` glides the pitch. */
function note(
  ac: AudioContext,
  out: AudioNode,
  at: number,
  freq: number,
  dur: number,
  { type = 'triangle' as Wave, vol = 0.25, to }: { type?: Wave; vol?: number; to?: number } = {},
) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, at)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + dur)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(vol, at + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  osc.connect(gain).connect(out)
  osc.start(at)
  osc.stop(at + dur + 0.02)
}

/** A burst of filtered noise; `from`→`to` sweeps the band-pass centre. */
function noise(ac: AudioContext, out: AudioNode, at: number, dur: number, from: number, to: number, vol = 0.3) {
  const len = Math.ceil(ac.sampleRate * dur)
  const buf = ac.createBuffer(1, len, ac.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  const src = ac.createBufferSource()
  src.buffer = buf
  const filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 1.2
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + dur)
  const gain = ac.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(vol, at + dur * 0.35)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(filter).connect(gain).connect(out)
  src.start(at)
  src.stop(at + dur)
}

function play(draw: (ac: AudioContext, out: GainNode, t: number) => void, force = false) {
  if (!force && !isSoundOn()) return
  const a = audio()
  if (!a) return
  try {
    draw(a.ac, a.out, a.ac.currentTime + 0.01)
  } catch {
    // audio unavailable: the game works silently
  }
}

// Notes (Hz)
const C5 = 523.25, E5 = 659.25, G5 = 783.99, A5 = 880, B5 = 987.77, C6 = 1046.5, E6 = 1318.5, G6 = 1568

export const sfx = {
  /** Soft wooden tick: steppers, small taps. */
  tick() {
    play((ac, out, t) => note(ac, out, t, 1800, 0.05, { type: 'sine', vol: 0.12, to: 900 }))
  },

  /** Coin "cha-ching": prices went up. */
  rise() {
    play((ac, out, t) => {
      note(ac, out, t, B5, 0.12, { type: 'square', vol: 0.09 })
      note(ac, out, t + 0.08, E6, 0.38, { type: 'square', vol: 0.09 })
      note(ac, out, t + 0.08, E6 * 2, 0.25, { type: 'sine', vol: 0.05 })
    })
  },

  /** Falling buzz + thud: a vegetable crashed. */
  crash(force = false) {
    play((ac, out, t) => {
      for (const [start, from, to] of [
        [0, 660, 330],
        [0.18, 440, 110],
      ] as const) {
        note(ac, out, t + start, from, 0.4, { type: 'square', vol: 0.16, to })
      }
      noise(ac, out, t + 0.5, 0.35, 900, 120, 0.25)
      note(ac, out, t + 0.5, 90, 0.35, { type: 'sine', vol: 0.35, to: 45 })
    }, force)
  },

  /** Rising-then-falling wind: tornado turned on. */
  tornado() {
    play((ac, out, t) => {
      noise(ac, out, t, 0.55, 250, 2400, 0.35)
      noise(ac, out, t + 0.45, 0.6, 2400, 300, 0.3)
    })
  },

  /** Bright three-note chime: a round was confirmed. */
  round() {
    play((ac, out, t) => {
      note(ac, out, t, 140, 0.08, { type: 'sine', vol: 0.3, to: 70 }) // wood knock
      ;[C6, E6, G6].forEach((f, i) => note(ac, out, t + 0.06 + i * 0.07, f, 0.35, { vol: 0.13 }))
    })
  },

  /** Down-step: undo. */
  undo() {
    play((ac, out, t) => {
      note(ac, out, t, G5, 0.12, { vol: 0.15 })
      note(ac, out, t + 0.1, C5, 0.2, { vol: 0.15 })
    })
  },

  /** Bubble pop: a player joined. */
  join() {
    play((ac, out, t) => note(ac, out, t, 380, 0.14, { type: 'sine', vol: 0.25, to: 1100 }))
  },

  /** Short fanfare: the game started. */
  start() {
    play((ac, out, t) => {
      ;[C5, E5, G5].forEach((f, i) => note(ac, out, t + i * 0.11, f, 0.18, { type: 'square', vol: 0.08 }))
      note(ac, out, t + 0.33, C6, 0.5, { type: 'square', vol: 0.09 })
      note(ac, out, t + 0.33, C5, 0.5, { vol: 0.12 })
    })
  },

  /** Victory fanfare: the game is over. */
  finish() {
    play((ac, out, t) => {
      const line: [number, number, number][] = [
        [0, G5, 0.14],
        [0.14, G5, 0.14],
        [0.28, G5, 0.14],
        [0.42, E5, 0.3],
        [0.74, A5, 0.14],
        [0.88, G5, 0.14],
        [1.02, C6, 0.8],
      ]
      for (const [at, f, d] of line) note(ac, out, t + at, f, d, { type: 'square', vol: 0.08 })
      ;[C5, E5, G5].forEach((f) => note(ac, out, t + 1.02, f, 0.9, { vol: 0.1 }))
      noise(ac, out, t + 1.02, 0.5, 6000, 3000, 0.08) // cymbal shimmer
    })
  },
}
