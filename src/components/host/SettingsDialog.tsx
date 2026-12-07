'use client'

import { useState } from 'react'
import { isCrashSoundOn, playCrashSound, setCrashSoundOn } from '@/lib/crash-alert'
import { Dialog } from '@/components/ui/Dialog'
import type { CrashTo } from '@/game/engine'
import type { HostAction } from '@/server/room-service'
import { LangSwitch } from '@/i18n/LangSwitch'
import { texts } from '@/i18n/lang'
import { useTexts } from '@/i18n/LangProvider'

const T = texts({
  vi: {
    title: 'Cài đặt',
    language: 'Ngôn ngữ',
    crashTo: 'Vượt giá 5 thì sập về',
    afterCrash: 'Giá sau khi sập',
    sound: 'Âm thanh trò chơi',
    on: 'Bật',
    off: 'Tắt',
    pin: 'PIN Host',
    hide: 'Ẩn',
    show: 'Hiện',
    noPin: 'Không có PIN trên máy này',
    pinHint: 'Máy khác nhập PIN này ở nút “Nhận quyền Host” để điều khiển bàn.',
  },
  en: {
    title: 'Settings',
    language: 'Language',
    crashTo: 'Above price 5 it crashes to',
    afterCrash: 'Price after a crash',
    sound: 'Game sounds',
    on: 'On',
    off: 'Off',
    pin: 'Host PIN',
    hide: 'Hide',
    show: 'Show',
    noPin: 'No PIN on this device',
    pinHint: 'Another device enters this PIN under “Become host” to control the table.',
  },
})

interface Props {
  crashTo: CrashTo
  /** PIN stored on this device at room creation, if any. */
  pin: string | null
  pending: boolean
  run: (action: HostAction) => Promise<string | null>
  onClose: () => void
}

const CHOICES: CrashTo[] = [0, 1]

/** crashTo choice and this device's host PIN. */
export function SettingsDialog({ crashTo, pin, pending, run, onClose }: Props) {
  const t = useTexts(T)
  const [showPin, setShowPin] = useState(false)
  const [sound, setSound] = useState(isCrashSoundOn)
  return (
    <Dialog title={t.title} onClose={onClose}>
      <h3 className="mb-2 text-xl font-bold">{t.language}</h3>
      <div className="mb-6">
        <LangSwitch tone="paper" />
      </div>

      <h3 className="mb-2 text-xl font-bold">{t.crashTo}</h3>
      <div className="mb-6 flex gap-3" role="group" aria-label={t.afterCrash}>
        {CHOICES.map((v) => {
          const on = v === crashTo
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              disabled={pending}
              onClick={() => {
                if (!on) void run({ type: 'setCrashTo', value: v })
              }}
              className={`font-display min-h-14 flex-1 rounded-xl border-4 text-3xl font-extrabold disabled:opacity-60 ${
                on ? 'border-green-700 bg-green-700 text-white' : 'border-paper-edge bg-white text-ink'
              }`}
            >
              {v}
            </button>
          )
        })}
      </div>

      <h3 className="mb-2 text-xl font-bold">{t.sound}</h3>
      <div className="mb-6 flex gap-3" role="group" aria-label={t.sound}>
        {[true, false].map((v) => (
          <button
            key={String(v)}
            type="button"
            aria-pressed={sound === v}
            onClick={() => {
              setCrashSoundOn(v)
              setSound(v)
              if (v) playCrashSound() // preview, and unlocks audio on this tablet
            }}
            className={`min-h-14 flex-1 rounded-xl border-4 text-2xl font-extrabold ${
              sound === v ? 'border-green-700 bg-green-700 text-white' : 'border-paper-edge bg-white text-ink'
            }`}
          >
            {v ? t.on : t.off}
          </button>
        ))}
      </div>

      <h3 className="mb-1 text-xl font-bold">{t.pin}</h3>
      {pin ? (
        <div className="flex items-center gap-4">
          <span className="font-display text-5xl font-extrabold tracking-[0.3em]">
            {showPin ? pin : '••••'}
          </span>
          <button
            type="button"
            className="min-h-11 rounded-xl px-3 text-lg font-bold underline"
            onClick={() => setShowPin((s) => !s)}
          >
            {showPin ? t.hide : t.show}
          </button>
        </div>
      ) : (
        <p className="text-lg text-ink-soft">{t.noPin}</p>
      )}
      <p className="mt-2 text-base text-ink-soft">
        {t.pinHint}
      </p>
    </Dialog>
  )
}
