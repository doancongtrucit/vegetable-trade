import { CreateRoom } from '@/components/home/CreateRoom'
import { JoinByCode } from '@/components/home/JoinByCode'
import { VegIcon } from '@/components/VegIcon'
import { VEG_IDS } from '@/game/vegetables'

export default function Home() {
  return (
    <main className="wood-table flex min-h-dvh flex-1 flex-col items-center justify-center gap-6 p-5">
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
          Thương Vụ Rau Củ
        </h1>
        <p className="text-lg font-semibold text-paper/90">Bảng giá realtime cho cả bàn chơi</p>
      </div>

      <section className="paper-card flex w-full max-w-sm flex-col gap-3 px-5 pt-5 pb-5">
        <h2 className="font-display text-2xl leading-tight font-extrabold">Chủ bàn</h2>
        <p className="text-base text-ink-soft">Tạo bàn trên máy tính bảng đặt giữa bàn chơi.</p>
        <CreateRoom />
      </section>

      <section className="paper-card flex w-full max-w-sm flex-col gap-2 px-5 pt-5 pb-5">
        <h2 className="font-display text-2xl leading-tight font-extrabold">Người chơi</h2>
        <p className="text-base text-ink-soft">Quét mã QR trên bảng giá, hoặc nhập mã bàn.</p>
        <JoinByCode />
      </section>
    </main>
  )
}
