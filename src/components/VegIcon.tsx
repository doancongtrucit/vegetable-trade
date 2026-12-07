import { VEGETABLES, type VegId } from '@/game/vegetables'

interface Props {
  id: VegId
  /** Diameter in px, or any CSS length (e.g. `min(64px, 70cqh)`) to scale with a container. */
  size?: number | string
  className?: string
}

/** Round colored chip with the vegetable's emoji (original CSS art, no images). */
export function VegIcon({ id, size = 40, className = '' }: Props) {
  const veg = VEGETABLES[id]
  // Border/shadow thickness: proportional for numeric sizes, a fixed 3px for CSS lengths.
  const px = (f: number, min: number) =>
    typeof size === 'number' ? `${Math.max(min, size * f)}px` : `${min + 1}px`
  return (
    <span
      role="img"
      aria-label={veg.name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: typeof size === 'number' ? size * 0.55 : `calc(${size} * 0.55)`,
        lineHeight: 1,
        background: `radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.55), transparent 55%), ${veg.color}`,
        boxShadow: `inset 0 -${px(1 / 14, 2)} 0 rgb(0 0 0 / 0.22), 0 2px 4px rgb(0 0 0 / 0.3)`,
        border: `${px(1 / 24, 2)} solid rgb(255 255 255 / 0.75)`,
      }}
    >
      {veg.emoji}
    </span>
  )
}
