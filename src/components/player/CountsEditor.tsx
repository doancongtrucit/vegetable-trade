import { VegIcon } from '@/components/VegIcon'
import { VEG_IDS, VEGETABLES, type VegRecord } from '@/game/vegetables'
import { clampCount } from '@/lib/counts-sync'
import { MAX_CARD_COUNT } from '@/lib/host-ui'

interface Props {
  counts: VegRecord
  onChange: (counts: VegRecord) => void
  disabled?: boolean
}

const BTN =
  'flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-paper-edge bg-white text-3xl font-extrabold text-ink shadow-[0_3px_0_rgb(122_95_67/0.45)] active:translate-y-0.5 active:shadow-none disabled:opacity-35 disabled:active:translate-y-0'

/**
 * Card counts per vegetable with big −/+ steppers (0..45). Purely presentational:
 * this is the seam for a future "scan my cards" OCR step (spec §6.4) — anything that
 * produces a VegRecord can feed it.
 */
export function CountsEditor({ counts, onChange, disabled = false }: Props) {
  const set = (id: (typeof VEG_IDS)[number], delta: number) =>
    onChange({ ...counts, [id]: clampCount(counts[id] + delta) })

  return (
    <ul className="flex flex-col gap-2">
      {VEG_IDS.map((id) => {
        const name = VEGETABLES[id].name
        const value = counts[id]
        return (
          <li key={id} className="flex items-center gap-3 rounded-2xl bg-paper-edge/35 px-2 py-1.5">
            <VegIcon id={id} size={44} />
            <span className="min-w-0 flex-1 truncate text-lg font-bold">{name}</span>
            <div className="flex items-center gap-1" role="group" aria-label={`Số thẻ ${name}`}>
              <button
                type="button"
                className={BTN}
                aria-label={`Bớt 1 thẻ ${name}`}
                disabled={disabled || value <= 0}
                onClick={() => set(id, -1)}
              >
                −
              </button>
              <output
                className="font-display w-12 text-center text-4xl leading-none font-extrabold tabular-nums"
                aria-live="polite"
              >
                {value}
              </output>
              <button
                type="button"
                className={BTN}
                aria-label={`Thêm 1 thẻ ${name}`}
                disabled={disabled || value >= MAX_CARD_COUNT}
                onClick={() => set(id, 1)}
              >
                +
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
