import type { VegId } from '@/game/vegetables'

const INK = '#2b2118'
const LINE = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

/** Soft white cloud behind the vegetable, like the splash on the cards. */
function Splash() {
  return (
    <path
      d="M13 31c-2-9 6-17 15-15 5-6 16-5 19 3 8 1 12 10 7 16 2 8-6 14-13 11-5 5-15 4-18-2-8 0-13-7-10-13z"
      fill="#fff"
      opacity={0.92}
    />
  )
}

function Corn() {
  return (
    <>
      <g transform="rotate(-18 32 33)">
        <ellipse cx={32} cy={31} rx={9} ry={17} fill="#f7c935" {...LINE} />
        <g stroke="#c98f12" strokeWidth={1.3} strokeLinecap="round">
          <path d="M29 18v26M35 18v26M26 22h12M24 28h16M24 34h16M25 40h14" />
        </g>
        <ellipse cx={28.5} cy={24} rx={2} ry={4} fill="#fff" opacity={0.6} />
      </g>
      <path d="M33 55C20 52 14 40 18 27c3 10 8 18 15 23z" fill="#6cb33f" {...LINE} />
      <path d="M33 55c12-3 18-13 16-26-4 10-9 17-16 21z" fill="#8cc63f" {...LINE} />
    </>
  )
}

function Eggplant() {
  return (
    <>
      <path
        d="M38 24c10 2 12 16 4 26-7 8-22 6-24-4-2-8 6-12 10-16 3-3 5-6 10-6z"
        fill="#7d3fa3"
        {...LINE}
      />
      <path d="M24 44c1 4 5 6 9 6" stroke="#fff" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.55} />
      <path d="M33 25c3-6 11-6 14-2-3 1-5 4-5 7-3-3-6-3-9-5z" fill="#5aa83c" {...LINE} />
      <path d="M44 20l4-7" {...LINE} strokeWidth={3} />
    </>
  )
}

function Carrot() {
  return (
    <>
      <path d="M44 21c-2-8 1-12 3-15 1 5 0 10-1 15" fill="#4caf3e" {...LINE} />
      <path d="M46 22c6-7 10-7 13-7-3 5-8 7-12 9" fill="#4caf3e" {...LINE} />
      <path d="M44 21c-5-5-9-5-11-5 2 4 6 7 10 8" fill="#6cc04a" {...LINE} />
      <path d="M41 19c7 2 9 9 5 13L21 53c-3 2-7-1-4-5z" fill="#f07b22" {...LINE} />
      <path d="M33 30l4 3M27 38l3 2M23 45l3 2" stroke="#b9520f" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M38 24l-6 6" stroke="#fff" strokeWidth={2} strokeLinecap="round" opacity={0.5} />
    </>
  )
}

function Tomato() {
  return (
    <>
      <ellipse cx={32} cy={38} rx={17} ry={14} fill="#e5332f" {...LINE} />
      <ellipse cx={24} cy={33} rx={4} ry={3} fill="#fff" opacity={0.55} />
      <path
        d="M32 21l3 5 7-1-5 4 3 5-8-3-8 3 3-5-5-4 7 1z"
        fill="#3c9a3a"
        {...LINE}
        strokeWidth={1.8}
      />
      <path d="M32 23v-6" {...LINE} strokeWidth={3} />
    </>
  )
}

function Broccoli() {
  return (
    <>
      <path d="M27 40h10l3 14c-4 2-12 2-16 0z" fill="#9bd36a" {...LINE} />
      <path d="M32 44v8" stroke="#6aa63f" strokeWidth={1.6} strokeLinecap="round" />
      <circle cx={21} cy={33} r={8} fill="#3e9b3a" {...LINE} />
      <circle cx={43} cy={33} r={8} fill="#3e9b3a" {...LINE} />
      <circle cx={32} cy={25} r={10} fill="#4aab42" {...LINE} />
      <circle cx={32} cy={37} r={8} fill="#3e9b3a" {...LINE} />
      <g fill="#2a7a2b">
        <circle cx={29} cy={22} r={1.6} />
        <circle cx={35} cy={27} r={1.6} />
        <circle cx={19} cy={33} r={1.4} />
        <circle cx={45} cy={31} r={1.4} />
        <circle cx={31} cy={38} r={1.4} />
      </g>
      <circle cx={28} cy={21} r={2.4} fill="#fff" opacity={0.45} />
    </>
  )
}

const ART: Record<VegId, () => React.JSX.Element> = {
  corn: Corn,
  eggplant: Eggplant,
  carrot: Carrot,
  tomato: Tomato,
  cabbage: Broccoli,
}

/** Original hand-drawn vegetable art (cartoon style with a dark outline). */
export function VegArt({ id }: { id: VegId }) {
  const Art = ART[id]
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden focusable="false">
      <Splash />
      <Art />
    </svg>
  )
}
