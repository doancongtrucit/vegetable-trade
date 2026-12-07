import { stepValue } from '@/lib/host-ui'

interface Props {
  value: number
  min: number
  max: number
  onChange: (v: number) => void
  /** Accessible name of the value, e.g. the vegetable name. */
  label: string
  disabled?: boolean
}

const STEP_BTN =
  'flex size-11 items-center justify-center rounded-full border-2 border-paper-edge bg-white text-2xl font-extrabold text-ink active:scale-90 disabled:opacity-40'

/** Big −/+ stepper clamped to [min, max]. */
export function Stepper({ value, min, max, onChange, label, disabled }: Props) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <button
        type="button"
        className={STEP_BTN}
        aria-label={`Giảm ${label}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(stepValue(value, -1, min, max))}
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
        disabled={disabled || value >= max}
        onClick={() => onChange(stepValue(value, 1, min, max))}
      >
        +
      </button>
    </div>
  )
}
