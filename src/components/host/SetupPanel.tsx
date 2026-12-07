'use client'

import { BTN_PRIMARY } from '@/components/ui/styles'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    intro: 'Mọi loại rau bắt đầu ở giá 0.',
    joined: (n: number) => `${n} người đã vào bàn, mời thêm bằng mã QR.`,
    invite: 'Mời mọi người quét mã QR để vào bàn.',
    start: 'Bắt đầu…',
  },
  en: {
    intro: 'Every vegetable starts at price 0.',
    joined: (n: number) => `${n} at the table, invite more with the QR code.`,
    invite: 'Ask everyone to scan the QR code to join.',
    start: 'Start…',
  },
})

interface Props {
  playerCount: number
  pending: boolean
  onStart: () => void
}

/** Before the game: prices are fixed at 0; start opens the rounds / turn-order dialog. */
export function SetupPanel({ playerCount, pending, onStart }: Props) {
  const t = useTexts(T)
  return (
    <div className="flex items-center gap-3">
      <p className="flex-1 px-1 text-lg font-semibold">
        {t.intro}{' '}
        {playerCount > 0 ? t.joined(playerCount) : t.invite}
      </p>
      <button
        type="button"
        className={`${BTN_PRIMARY} w-[160px] shrink-0 text-xl`}
        disabled={pending}
        onClick={onStart}
      >
        {t.start}
      </button>
    </div>
  )
}
