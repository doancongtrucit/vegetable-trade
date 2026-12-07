'use client'

import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react'
import type { VegId } from '@/game/vegetables'
import { LANG_COOKIE, type Lang, type Texts, vegName } from './lang'

interface LangContext {
  lang: Lang
  setLang: (lang: Lang) => void
}

const Ctx = createContext<LangContext>({ lang: 'vi', setLang: () => {} })

/** Holds the device's language; `initial` comes from the server (cookie / Accept-Language). */
export function LangProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setState] = useState<Lang>(initial)
  const setLang = useCallback((next: Lang) => {
    setState(next)
    // A year, whole site: the next page load (and the server render) uses it too.
    document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`
    document.documentElement.lang = next
  }, [])
  const value = useMemo(() => ({ lang, setLang }), [lang, setLang])
  return <Ctx value={value}>{children}</Ctx>
}

/** The current language and a setter (for the VI/EN switch). */
export const useLang = (): LangContext => use(Ctx)

/** This component's texts in the current language: `const t = useTexts(T)`. */
export function useTexts<V>(t: Texts<V>): V {
  return t[use(Ctx).lang]
}

/** Vegetable display name in the current language. */
export function useVegName(): (id: VegId) => string {
  const { lang } = use(Ctx)
  return useCallback((id: VegId) => vegName(id, lang), [lang])
}
