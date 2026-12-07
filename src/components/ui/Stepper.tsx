import { STEP_BTN } from '@/components/ui/styles'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'
import { stepValue } from '@/lib/host-ui'

const T = texts({
  vi: { dec: (label: string) => `Giảm ${label}`, inc: (label: string) => `Tăng ${label}` },
  en: { dec: (label: string) => `Decrease ${label}`, inc: (label: string) => `Increase ${label}` },
})

type Props = {
  value: number
  /** Accessible name of the value, e.g. the vegetable name. */
  label: string
  disabled?: boolean
} & (
  | { onChange: (v: number) => void; min: number; max: number; onStep?: never; canStep?: never }
  | {
      /**
       * Custom stepping instead of value ± 1 within [min, max] (e.g. counting +1 steps of a
       * round, where + at the ceiling crashes): `canStep` enables each button, `onStep` handles the tap.
       */
      onStep: (delta: 1 | -1) => void
      canStep: (delta: 1 | -1) => boolean
      onChange?: never
      min?: never
      max?: never
    }
)

/** Big −/+ stepper clamped to [min, max] (or custom via onStep/canStep). */
export function Stepper(props: Props) {
  const { value, label, disabled } = props
  const t = useTexts(T)
  const can = (delta: 1 | -1) =>
    props.canStep ? props.canStep(delta) : stepValue(value, delta, props.min, props.max) !== value
  const step = (delta: 1 | -1) =>
    props.onStep ? props.onStep(delta) : props.onChange(stepValue(value, delta, props.min, props.max))
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <button
        type="button"
        className={STEP_BTN}
        aria-label={t.dec(label)}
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
        aria-label={t.inc(label)}
        disabled={disabled || !can(1)}
        onClick={() => step(1)}
      >
        +
      </button>
    </div>
  )
}
