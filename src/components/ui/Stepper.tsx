import { stepValue } from '@/lib/host-ui'

interface Props {
  value: number
  min: number
  max: number
  onChange: (v: number) => void
  /** Accessible name of the value, e.g. the vegetable name. */
  label: string
  disabled?: boolean
  /**
   * Custom stepping instead of value ± 1 within [min, max] (e.g. counting +1 steps of a round,
   * where + at the ceiling crashes): `canStep` enables each button, `onStep` handles the tap.
   */
  onStep?: (delta: 1 | -1) => void
  canStep?: (delta: 1 | -1) => boolean
}

const STEP_BTN =
  'flex size-11 items-center justify-center rounded-full border-2 border-paper-edge bg-white text-2xl font-extrabold text-ink active:scale-90 disabled:opacity-40'

/** Big −/+ stepper clamped to [min, max] (or custom via onStep/canStep). */
export function Stepper({ value, min, max, onChange, label, disabled, onStep, canStep }: Props) {
  const can = (delta: 1 | -1) =>
    canStep ? canStep(delta) : stepValue(value, delta, min, max) !== value
  const step = (delta: 1 | -1) =>
    onStep ? onStep(delta) : onChange(stepValue(value, delta, min, max))
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <button
        type="button"
        className={STEP_BTN}
        aria-label={`Giảm ${label}`}
        disabled={disabled || !can(-1)}
        onClick={() => step(-1)}
      >
        −
      </button>
      <span className="font-display w-9 text-center text-3xl leading-none font-extrabold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={STEP_BTN}
        aria-label={`Tăng ${label}`}
        disabled={disabled || !can(1)}
        onClick={() => step(1)}
      >
        +
      </button>
    </div>
  )
}
