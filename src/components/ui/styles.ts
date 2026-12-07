/** Shared touch-friendly button looks (≥44px targets). */
const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-300'

export const BTN_WOOD = `${BASE} border-2 border-white/25 bg-[rgb(52_31_13)] text-paper hover:bg-[rgb(70_42_18)]`
export const BTN_PAPER = `${BASE} border-2 border-paper-edge bg-paper text-ink hover:bg-white`
export const BTN_PRIMARY = `${BASE} bg-green-700 text-white shadow-[0_3px_0_rgb(10_60_25)] hover:bg-green-800`
export const BTN_DANGER = `${BASE} bg-crash text-white shadow-[0_3px_0_rgb(110_25_10)] hover:brightness-95`
export const BTN_AMBER = `${BASE} border-2 border-amber-200 bg-amber-400 text-ink shadow-md hover:bg-amber-300`
/** Round −/+ and reorder buttons: round, ≥44px. */
export const STEP_BTN =
  'flex size-11 items-center justify-center rounded-full border-2 border-paper-edge bg-white text-2xl font-extrabold text-ink active:scale-90 disabled:opacity-40'
export const INPUT =
  'min-h-11 rounded-xl border-2 border-paper-edge bg-white px-3 text-lg text-ink outline-none focus:border-ink-soft'
