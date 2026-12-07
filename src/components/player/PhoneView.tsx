'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { ConnectionDot } from '@/components/board/ConnectionDot'
import { Leaderboard } from '@/components/Leaderboard'
import { rankPlayers } from '@/game/score'
import type { VegRecord } from '@/game/vegetables'
import type { RoomStatus } from '@/lib/use-room'
import type { PlayerRow, RoomRow } from '@/server/store'
import { CountsEditor } from './CountsEditor'
import { MiniPriceList } from './MiniPriceList'
import { Podium } from './Podium'
import { TurnCard } from './TurnCard'
import { LangSwitch } from '@/i18n/LangSwitch'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'
import { ScoreCard } from './ScoreCard'

export interface PhoneMe {
  /** The player's row with the counts currently on screen (may be ahead of the server). */
  row: PlayerRow
  onCountsChange: (counts: VegRecord) => void
}

interface Props {
  code: string
  room: RoomRow | null
  prevRoom: RoomRow | null
  players: PlayerRow[]
  status: RoomStatus
  /** null: not joined yet, `join` is shown instead of the editor. */
  me: PhoneMe | null
  join: ReactNode
}

const T = texts({
  vi: {
    title: 'Thương Vụ Rau Củ',
    table: (code: string) => `Bàn ${code}`,
    notFound: 'Không tìm thấy bàn',
    home: 'Về trang chủ',
    loading: 'Đang tải…',
    setup: 'Chuẩn bị',
    over: 'Kết thúc',
    round: (n: number, total: number) => `Vòng ${n}/${total}`,
    cardsOf: (name: string) => `Thẻ của ${name}`,
    joinTitle: 'Tham gia chơi',
    bigBoard: 'Mở bảng lớn',
  },
  en: {
    title: 'Vegetable Stock',
    table: (code: string) => `Table ${code}`,
    notFound: 'Table not found',
    home: 'Back to home',
    loading: 'Loading…',
    setup: 'Setup',
    over: 'Game over',
    round: (n: number, total: number) => `Round ${n}/${total}`,
    cardsOf: (name: string) => `${name}'s cards`,
    joinTitle: 'Join the game',
    bigBoard: 'Open big board',
  },
})

function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="wood-table flex min-h-dvh flex-1 flex-col items-center justify-center gap-4 p-6">
      <div className="paper-card font-display px-8 pt-5 pb-3 text-center text-4xl font-extrabold">
        {title}
      </div>
      {children}
    </main>
  )
}

const CARD_TITLE = 'font-display mb-2 text-2xl leading-tight font-extrabold'

/** Portrait player view: prices, own counts + score, leaderboard. Presentational. */
export function PhoneView({ code, room, prevRoom, players, status, me, join }: Props) {
  const t = useTexts(T)
  if (status === 'not_found') {
    return (
      <Message title={t.notFound}>
        <Link href="/" className="text-lg font-bold text-paper underline">
          {t.home}
        </Link>
      </Message>
    )
  }
  if (!room) {
    return (
      <Message title={t.loading}>
        <ConnectionDot status={status} />
      </Message>
    )
  }

  const finished = room.status === 'finished'
  // My row as shown locally replaces the server copy (or is added right after joining).
  const all = me ? [...players.filter((p) => p.id !== me.row.id), me.row] : players
  const mine = me ? rankPlayers(all, room.prices).find((p) => p.id === me.row.id) : undefined

  return (
    <main className="wood-table flex min-h-dvh flex-1 flex-col gap-3 p-3 pb-6">
      <header className="flex items-center gap-2 text-paper">
        <div className="min-w-0 flex-1">
          <h1
            className="font-display truncate text-xl leading-none font-extrabold min-[400px]:text-2xl"
            style={{ textShadow: '0 2px 0 rgb(40 20 5 / 0.6)' }}
          >
            {t.title}
          </h1>
          <p className="text-sm font-semibold whitespace-nowrap opacity-85">{t.table(code)}</p>
        </div>
        <ConnectionDot status={status} />
        <LangSwitch compact />
        <span
          className="paper-card font-display shrink-0 px-2.5 pt-1.5 pb-0.5 text-lg leading-tight min-[400px]:px-3 min-[400px]:text-xl font-extrabold text-ink"
          aria-live="polite"
        >
          {room.status === 'setup'
            ? t.setup
            : room.status === 'finished'
              ? t.over
              : t.round(Math.min(room.round + 1, room.total_rounds), room.total_rounds)}
        </span>
      </header>

      <TurnCard room={room} players={all} meId={me?.row.id ?? null} />
      <MiniPriceList room={room} prevRoom={prevRoom} />

      {me && mine ? (
        <>
          <ScoreCard score={mine.score} rank={mine.rank} total={all.length} finished={finished} />
          <section className="paper-card px-3 pt-3 pb-3">
            <h2 className={`${CARD_TITLE} truncate px-1`}>{t.cardsOf(me.row.name)}</h2>
            <CountsEditor counts={me.row.counts} onChange={me.onCountsChange} />
          </section>
        </>
      ) : (
        <section className="paper-card px-4 pt-4 pb-4">
          <h2 className={CARD_TITLE}>{t.joinTitle}</h2>
          {join}
        </section>
      )}

      {finished && <Podium players={all} prices={room.prices} />}
      <Leaderboard players={all} prices={room.prices} finished={finished} expandable />

      <Link
        href={`/r/${encodeURIComponent(code)}/board`}
        className="self-center rounded-xl px-4 py-2 text-lg font-bold text-paper underline underline-offset-4"
      >
        {t.bigBoard}
      </Link>
    </main>
  )
}
