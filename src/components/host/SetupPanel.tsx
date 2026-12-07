'use client'

import { BTN_PRIMARY } from '@/components/ui/styles'

interface Props {
  playerCount: number
  pending: boolean
  onStart: () => void
}

/** Before the game: prices are fixed at 0; start opens the rounds / turn-order dialog. */
export function SetupPanel({ playerCount, pending, onStart }: Props) {
  return (
    <div className="flex items-center gap-3">
      <p className="flex-1 px-1 text-lg font-semibold">
        Mọi loại rau bắt đầu ở giá 0.{' '}
        {playerCount > 0
          ? `${playerCount} người đã vào bàn, mời thêm bằng mã QR.`
          : 'Mời mọi người quét mã QR để vào bàn.'}
      </p>
      <button
        type="button"
        className={`${BTN_PRIMARY} w-[160px] shrink-0 text-xl`}
        disabled={pending}
        onClick={onStart}
      >
        Bắt đầu…
      </button>
    </div>
  )
}
