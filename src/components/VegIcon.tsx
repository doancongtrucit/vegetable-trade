import { VEGETABLES, type VegId } from '@/game/vegetables'

interface Props {
  id: VegId
  /** Diameter in px. */
  size?: number
  className?: string
}

/** Round colored chip with the vegetable's emoji (original CSS art, no images). */
export function VegIcon({ id, size = 40, className = '' }: Props) {
  const veg = VEGETABLES[id]
  return (
    <span
      role="img"
      aria-label={veg.name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.55,
        lineHeight: 1,
        background: `radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.55), transparent 55%), ${veg.color}`,
        boxShadow: `inset 0 -${Math.max(2, size / 14)}px 0 rgb(0 0 0 / 0.22), 0 2px 4px rgb(0 0 0 / 0.3)`,
        border: `${Math.max(2, size / 24)}px solid rgb(255 255 255 / 0.75)`,
      }}
    >
      {veg.emoji}
    </span>
  )
}
