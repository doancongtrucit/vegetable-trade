'use client'

import { CreateRoom } from '@/components/home/CreateRoom'
import { JoinByCode } from '@/components/home/JoinByCode'
import { VegIcon } from '@/components/VegIcon'
import { VEG_IDS } from '@/game/vegetables'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'
import { LangSwitch } from '@/i18n/LangSwitch'

const T = texts({
  vi: {
    title: 'Thương Vụ Rau Củ',
    tagline: 'Bảng giá realtime cho cả bàn chơi',
    host: 'Chủ bàn',
    hostHint: 'Tạo bàn trên máy tính bảng đặt giữa bàn chơi.',
    player: 'Người chơi',
    playerHint: 'Quét mã QR trên bảng giá, hoặc nhập mã bàn.',
    madeBy: 'Phát triển bởi',
    support: 'Hỗ trợ',
    report: 'Báo lỗi / góp ý',
    source: 'Mã nguồn',
  },
  en: {
    title: 'Vegetable Stock',
    tagline: 'A live price board for the whole table',
    host: 'Host',
    hostHint: 'Create a table on the tablet in the middle of the table.',
    player: 'Players',
    playerHint: 'Scan the QR code on the price board, or enter the table code.',
    madeBy: 'Made by',
    support: 'Support',
    report: 'Report a bug / feedback',
    source: 'Source code',
  },
})

const DEV_URL = 'https://github.com/doancongtrucit'
const REPO_URL = 'https://github.com/doancongtrucit/vegetable-trade'
const LINK = 'underline decoration-paper/40 underline-offset-2 hover:text-paper hover:decoration-paper'

export function Home() {
  const t = useTexts(T)
  return (
    <main className="wood-table relative flex min-h-dvh flex-1 flex-col items-center justify-center gap-6 p-5">
      <div className="absolute top-4 right-4">
        <LangSwitch />
      </div>
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex gap-1.5" aria-hidden>
          {VEG_IDS.map((id) => (
            <VegIcon key={id} id={id} size={44} />
          ))}
        </div>
        <h1
          className="font-display text-5xl leading-none font-extrabold text-paper"
          style={{ textShadow: '0 3px 0 rgb(40 20 5 / 0.6)' }}
        >
          {t.title}
        </h1>
        <p className="text-lg font-semibold text-paper/90">{t.tagline}</p>
      </div>

      <section className="paper-card flex w-full max-w-sm flex-col gap-3 px-5 pt-5 pb-5">
        <h2 className="font-display text-2xl leading-tight font-extrabold">{t.host}</h2>
        <p className="text-base text-ink-soft">{t.hostHint}</p>
        <CreateRoom />
      </section>

      <section className="paper-card flex w-full max-w-sm flex-col gap-2 px-5 pt-5 pb-5">
        <h2 className="font-display text-2xl leading-tight font-extrabold">{t.player}</h2>
        <p className="text-base text-ink-soft">{t.playerHint}</p>
        <JoinByCode />
      </section>

      <footer className="flex w-full max-w-sm flex-col items-center gap-1.5 pt-2 text-center text-sm font-semibold text-paper/85">
        <p>
          {t.madeBy}{' '}
          <a className={LINK} href={DEV_URL} target="_blank" rel="noopener noreferrer">
            @doancongtrucit
          </a>
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span className="text-paper/60">{t.support}:</span>
          <a className={LINK} href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer">
            {t.report}
          </a>
          <span aria-hidden className="text-paper/40">
            ·
          </span>
          <a className={LINK} href={REPO_URL} target="_blank" rel="noopener noreferrer">
            {t.source}
          </a>
        </p>
      </footer>
    </main>
  )
}
