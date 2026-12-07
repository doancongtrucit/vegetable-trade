import { VegArt } from '@/components/VegArt'
import { VEGETABLES, type VegId } from '@/game/vegetables'
import { useVegName } from '@/i18n/LangProvider'

interface Props {
  id: VegId
  /** Width/height in px, or any CSS length (e.g. `min(64px, 70cqh)`) to scale with a container. */
  size?: number | string
  className?: string
}

/** Mini vegetable card: card-coloured tile with a white border and the vegetable drawing. */
export function VegIcon({ id, size = 40, className = '' }: Props) {
  const veg = VEGETABLES[id]
  const vegName = useVegName()
  // Border/shadow thickness: proportional for numeric sizes, a fixed 3px for CSS lengths.
  const px = (f: number, min: number) =>
    typeof size === 'number' ? `${Math.max(min, size * f)}px` : `${min + 1}px`
  return (
    <span
      role="img"
      aria-label={vegName(id)}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[24%] ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 25%, rgb(255 255 255 / 0.35), transparent 60%), ${veg.color}`,
        boxShadow: `inset 0 -${px(1 / 14, 2)} 0 rgb(0 0 0 / 0.2), 0 2px 4px rgb(0 0 0 / 0.3)`,
        border: `${px(1 / 20, 2)} solid #fff`,
      }}
    >
      <VegArt id={id} />
    </span>
  )
}
