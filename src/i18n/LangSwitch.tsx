'use client'

import { LANGS } from './lang'
import { useLang } from './LangProvider'

const LABEL = { vi: 'VI', en: 'EN' } as const
const NAME = { vi: 'Tiếng Việt', en: 'English' } as const

/**
 * VI / EN pill. `tone`: on the wood table (light text) or on a paper card (dark text).
 * `compact`: one round button showing the current language; a tap switches to the other.
 */
export function LangSwitch({ tone = 'wood', compact = false }: { tone?: 'wood' | 'paper'; compact?: boolean }) {
  const { lang, setLang } = useLang()
  const frame =
    tone === 'wood' ? 'border-paper/40 bg-black/25 text-paper' : 'border-paper-edge bg-white text-ink'
  if (compact) {
    const next = LANGS.find((l) => l !== lang) ?? lang
    return (
      <button
        type="button"
        onClick={() => setLang(next)}
        aria-label={`${NAME[lang]} → ${NAME[next]}`}
        className={`flex size-11 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold ${frame}`}
      >
        {LABEL[lang]}
      </button>
    )
  }
  return (
    <div
      className={`inline-flex shrink-0 rounded-full border-2 p-0.5 text-sm font-extrabold ${frame}`}
      role="group"
      aria-label="Language / Ngôn ngữ"
    >
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          aria-label={NAME[l]}
          onClick={() => setLang(l)}
          className={`min-h-10 min-w-11 rounded-full px-2.5 tracking-wide ${
            lang === l ? 'bg-amber-400 text-ink shadow' : 'opacity-75'
          }`}
        >
          {LABEL[l]}
        </button>
      ))}
    </div>
  )
}
