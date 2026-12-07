import { useId } from 'react'
import type { VegId } from '@/game/vegetables'

const INK = '#2b2118'
const LINE = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** `p` is a unique prefix so gradient/clip ids never collide between icons on one page. */
type ArtProps = { p: string }

/** Soft white cloud behind the vegetable, like the splash on the cards, plus a ground shadow. */
function Splash() {
  return (
    <>
      <g fill="#fff" opacity={0.85}>
        <circle cx={22} cy={28} r={11} />
        <circle cx={34} cy={21} r={12} />
        <circle cx={44} cy={30} r={11} />
        <circle cx={38} cy={41} r={11} />
        <circle cx={24} cy={41} r={10} />
        <circle cx={32} cy={32} r={13} />
      </g>
      <ellipse cx={32} cy={56} rx={15} ry={3.2} fill="#000" opacity={0.14} />
    </>
  )
}

/* ---------------------------------------------------------------- Corn */

const COB = 'M32 9c7 0 11 8 11 19s-4 19-11 19-11-8-11-19 4-19 11-19z'

function kernels() {
  const out: React.JSX.Element[] = []
  let row = 0
  for (let y = 9; y <= 48; y += 4.3, row++) {
    for (let x = 19 + (row % 2) * 2.3; x <= 45; x += 4.6) {
      out.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={2.15} />)
    }
  }
  return out
}

function Corn({ p }: ArtProps) {
  return (
    <>
      <defs>
        <radialGradient id={`${p}k`} cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="#fff6c2" />
          <stop offset="0.45" stopColor="#ffd43b" />
          <stop offset="1" stopColor="#eaa415" />
        </radialGradient>
        <linearGradient id={`${p}h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a6dd5c" />
          <stop offset="1" stopColor="#3f9a2e" />
        </linearGradient>
        <clipPath id={`${p}c`}>
          <path d={COB} />
        </clipPath>
      </defs>
      <g transform="rotate(-14 32 34)">
        {/* silk */}
        <path d="M31 10c-1-3-3-4-5-4M33 10c0-3 1-5 3-6M32 10c0-3 0-5-1-7" stroke="#b8742a" strokeWidth={1.4} strokeLinecap="round" fill="none" />
        <path d={COB} fill="#c9850e" />
        <g clipPath={`url(#${p}c)`}>
          <g fill={`url(#${p}k)`}>{kernels()}</g>
          <path d="M36 8c6 3 9 11 9 20s-3 17-10 20c4-5 6-12 6-20s-1-15-5-20z" fill="#7a4a00" opacity={0.22} />
          <ellipse cx={26.5} cy={22} rx={2.2} ry={7} fill="#fff" opacity={0.5} />
        </g>
        <path d={COB} fill="none" {...LINE} />
      </g>
      {/* husk leaves */}
      <path d="M32 57C18 55 12 42 15 25c4 10 9 17 17 21z" fill={`url(#${p}h)`} {...LINE} />
      <path d="M32 57c13-2 20-13 18-31-4 10-9 17-18 21z" fill={`url(#${p}h)`} {...LINE} />
      <path d="M19 33c2 8 6 13 12 17M46 35c-2 7-6 12-12 15" stroke="#2f7d22" strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.7} />
      <path d="M18 31c1 4 2 7 4 10" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.5} />
    </>
  )
}

/* ------------------------------------------------------------ Eggplant */

const EGG = 'M42 18c8 2 11 12 7 22-5 12-17 18-27 14-7-3-8-12-3-18 4-5 9-7 12-11 3-4 5-8 11-7z'

function Eggplant({ p }: ArtProps) {
  return (
    <>
      <defs>
        <linearGradient id={`${p}b`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#b57ae0" />
          <stop offset="0.45" stopColor="#7b3aa8" />
          <stop offset="1" stopColor="#47186a" />
        </linearGradient>
        <linearGradient id={`${p}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9ad45a" />
          <stop offset="1" stopColor="#3d8f2c" />
        </linearGradient>
        <clipPath id={`${p}c`}>
          <path d={EGG} />
        </clipPath>
      </defs>
      <path d={EGG} fill={`url(#${p}b)`} />
      <g clipPath={`url(#${p}c)`}>
        <path d="M52 26c1 13-9 27-24 29 8 2 20-2 25-14z" fill="#240a38" opacity={0.35} />
      </g>
      <path d={EGG} fill="none" {...LINE} />
      {/* gloss */}
      <path d="M22 47c-2-4 0-8 5-11" stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.65} />
      <circle cx={30} cy={33} r={1.6} fill="#fff" opacity={0.6} />
      {/* calyx */}
      <path
        d="M34 25c1-5 5-8 10-8 2-3 6-4 9-2-1 2-2 3-3 4 3 1 4 4 4 7-3-2-5-2-7-1 0 3-2 6-4 7-1-3-2-5-4-6-2 2-4 2-6 2 1-1 1-2 1-3z"
        fill={`url(#${p}l)`}
        {...LINE}
        strokeWidth={2}
      />
      <path d="M43 21c-2 1-4 3-5 5" stroke="#2f7d22" strokeWidth={1.2} strokeLinecap="round" fill="none" opacity={0.7} />
      {/* stem */}
      <path d="M45 19c0-5 2-8 6-10l2.4 2.2c-3 2-4.4 4.6-4.4 8z" fill="#6b9a34" {...LINE} strokeWidth={2} />
    </>
  )
}

/* -------------------------------------------------------------- Carrot */

const CARROT = 'M41 17c7-1 12 5 10 12-1 2-2 3-4 5L23 54c-4 3-9-1-6-5L36 21c1-2 3-4 5-4z'

function Carrot({ p }: ArtProps) {
  return (
    <>
      <defs>
        <linearGradient id={`${p}b`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb04a" />
          <stop offset="0.5" stopColor="#f57c1f" />
          <stop offset="1" stopColor="#d9530e" />
        </linearGradient>
        <linearGradient id={`${p}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9ee05a" />
          <stop offset="1" stopColor="#3a952c" />
        </linearGradient>
        <clipPath id={`${p}c`}>
          <path d={CARROT} />
        </clipPath>
      </defs>
      {/* leaves */}
      <path d="M44 18c-5-5-5-11-2-15 4 4 5 9 4 14z" fill={`url(#${p}l)`} {...LINE} strokeWidth={2} />
      <path d="M46 19c1-6 5-10 11-11-1 5-4 9-10 12z" fill={`url(#${p}l)`} {...LINE} strokeWidth={2} />
      <path d="M44 20c-5-3-11-2-14 1 4 3 10 3 14 0z" fill={`url(#${p}l)`} {...LINE} strokeWidth={2} />
      <path d="M43 6c1 4 2 7 2 11M54 10c-3 2-5 5-7 8M33 21c3 0 6 0 10-1" stroke="#2f7d22" strokeWidth={1.1} strokeLinecap="round" fill="none" opacity={0.75} />
      {/* root */}
      <path d={CARROT} fill={`url(#${p}b)`} />
      <g clipPath={`url(#${p}c)`}>
        <path d="M53 24c-2 6-6 10-12 15L22 57l8 2 25-30z" fill="#a8400a" opacity={0.3} />
      </g>
      <path d="M36 27l4 2.5M31 34l4 2.5M26 41l3.5 2M22 47l3 2" stroke="#b9480c" strokeWidth={1.6} strokeLinecap="round" />
      <path d={CARROT} fill="none" {...LINE} />
      <path d="M37 23L25 41" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.5} />
    </>
  )
}

/* -------------------------------------------------------------- Tomato */

const TOMATO = 'M32 24c-5-3-13-2-17 4-4 6-3 15 3 20 7 6 21 6 28 0 6-5 7-14 3-20-4-6-12-7-17-4z'

/** Five-pointed leafy calyx, slightly squashed so it sits on top of the fruit. */
function calyx(cx: number, cy: number) {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2 + 0.2
    const r = i % 2 === 0 ? 9 : 3
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r * 0.6).toFixed(1)}`)
  }
  return `M${pts.join('L')}z`
}

function Tomato({ p }: ArtProps) {
  return (
    <>
      <defs>
        <radialGradient id={`${p}b`} cx="35%" cy="35%" r="75%">
          <stop offset="0" stopColor="#ff8a72" />
          <stop offset="0.4" stopColor="#ee3a2e" />
          <stop offset="1" stopColor="#a8181b" />
        </radialGradient>
        <linearGradient id={`${p}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fd452" />
          <stop offset="1" stopColor="#3b8f2a" />
        </linearGradient>
        <clipPath id={`${p}c`}>
          <path d={TOMATO} />
        </clipPath>
      </defs>
      <path d={TOMATO} fill={`url(#${p}b)`} />
      <g clipPath={`url(#${p}c)`}>
        <path d="M50 30c2 12-6 22-20 23 10 3 22-1 24-12z" fill="#5c0a0d" opacity={0.3} />
      </g>
      <path d="M24 28c-1 4-1 8 1 11M40 28c1 4 1 8-1 11" stroke="#b81d1f" strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.6} />
      <path d={TOMATO} fill="none" {...LINE} />
      {/* shine */}
      <ellipse cx={22} cy={33} rx={4.2} ry={2.4} transform="rotate(-40 22 33)" fill="#fff" opacity={0.7} />
      <circle cx={19.5} cy={39} r={1.3} fill="#fff" opacity={0.6} />
      {/* calyx + stem */}
      <path d={calyx(32, 25)} fill={`url(#${p}l)`} {...LINE} strokeWidth={2} />
      <path d="M31 25c0-3 0-6 2-9l2.6 1.2c-1.4 2.6-1.8 5-1.6 7.8z" fill="#5e9a2e" {...LINE} strokeWidth={2} />
    </>
  )
}

/* ------------------------------------------------------------ Broccoli */

/** Deterministic 0..1 noise so the lumpy outlines are irregular but stable between renders. */
const noise = (k: number, seed: number) => (((k * 9301 + seed * 49297 + 233) % 233280) + 233280) % 233280 / 233280

/** Scalloped, cloud-like closed outline: `n` bumps around an ellipse, each a little different. */
function lumpy(cx: number, cy: number, rx: number, ry: number, n: number, seed: number, bulge = 0.2, ryTop = ry) {
  const angles = Array.from({ length: n }, (_, i) => ((i + (noise(i, seed) - 0.5) * 0.5) / n) * Math.PI * 2)
  const at = (a: number, k: number) => `${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * (Math.sin(a) < 0 ? ryTop : ry) * k).toFixed(1)}`
  let d = `M${at(angles[0], 1)}`
  for (let i = 0; i < n; i++) {
    const a0 = angles[i]
    const a1 = i === n - 1 ? angles[0] + Math.PI * 2 : angles[i + 1]
    const b = bulge * (0.6 + 0.8 * noise(i + 7, seed))
    // Quadratic control twice as far out as the wanted bump apex.
    d += `Q${at((a0 + a1) / 2, 2 * (1 + b) - Math.cos((a1 - a0) / 2))} ${at(a1, 1)}`
  }
  return `${d}z`
}

/** Domed crown: tall rounded top, flatter underside where the stalk enters. */
const CROWN = lumpy(32, 31, 19.5, 9, 13, 1, 0.1, 19)

/** Inner floret clusters (cx, cy, rx, ry, bumps), back to front. */
const CLUSTERS: [number, number, number, number, number][] = [
  [24, 18, 5.5, 4.5, 5],
  [40, 18, 5.5, 4.5, 5],
  [32, 17, 8.5, 6.5, 7],
  [23, 23, 7, 5.5, 6],
  [41, 23, 7, 5.5, 6],
  [17, 31, 6, 5, 6],
  [28, 28, 7, 5.5, 7],
  [38, 30, 6.5, 5, 6],
  [47, 32, 5, 4.5, 5],
  [24, 37, 5.5, 3.8, 5],
  [35, 38, 5.5, 3.8, 5],
]

const STALK = 'M26.5 57c2-5 3-10 2-15l-6-4 1.5-2.5 6.5 3.5 1-5h3.5l.5 5 6-4 2 2.5-6 5c-1 5 0 10 2 15q-6.5 2-13 0z'

function Broccoli({ p }: ArtProps) {
  return (
    <>
      <defs>
        <radialGradient id={`${p}f`} cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#9ad874" />
          <stop offset="0.5" stopColor="#4c9e40" />
          <stop offset="1" stopColor="#2b6f30" />
        </radialGradient>
        <linearGradient id={`${p}s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#d9efa6" />
          <stop offset="0.6" stopColor="#a6cf6c" />
          <stop offset="1" stopColor="#77a84a" />
        </linearGradient>
        <clipPath id={`${p}c`}>
          <path d={CROWN} />
        </clipPath>
      </defs>
      <g transform="rotate(-8 32 36)">
        {/* short stalk splitting into branches under the crown */}
        <path d={STALK} fill={`url(#${p}s)`} {...LINE} />
        <path d="M35 44c-.8 4-.3 8 1 12M30.5 46v8" stroke="#7fae4d" strokeWidth={1.3} strokeLinecap="round" fill="none" />
        {/* crown: dark crevices, lumpy clusters on top, one outline around it all */}
        <path d={CROWN} fill="#1d5228" />
        <g clipPath={`url(#${p}c)`}>
          {CLUSTERS.map(([x, y, rx, ry, n], i) => (
            <g key={i}>
              <path d={lumpy(x, y, rx, ry, n, i + 3, 0.18)} fill={`url(#${p}f)`} stroke="#1a4a22" strokeWidth={1} strokeLinejoin="round" />
              <path
                d={`M${x - rx * 0.45} ${y + ry * 0.15}q1-1.6 2 0q1-1.6 2 0M${x + rx * 0.05} ${y + ry * 0.5}q.9-1.4 1.8 0`}
                stroke="#245f2c"
                strokeWidth={0.9}
                strokeLinecap="round"
                fill="none"
                opacity={0.75}
              />
              <ellipse cx={x - rx * 0.35} cy={y - ry * 0.4} rx={rx * 0.22} ry={ry * 0.16} fill="#eaffd0" opacity={0.55} />
            </g>
          ))}
        </g>
        <path d={CROWN} fill="none" {...LINE} />
      </g>
    </>
  )
}

const ART: Record<VegId, (props: ArtProps) => React.JSX.Element> = {
  corn: Corn,
  eggplant: Eggplant,
  carrot: Carrot,
  tomato: Tomato,
  cabbage: Broccoli,
}

/** Original hand-drawn vegetable art (glossy cartoon style with a dark outline). */
export function VegArt({ id }: { id: VegId }) {
  const Art = ART[id]
  const p = `veg${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden focusable="false">
      <Splash />
      <Art p={p} />
    </svg>
  )
}
