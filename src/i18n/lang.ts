import type { VegId } from '@/game/vegetables'

/** UI languages. Vietnamese is the game's own language and the default. */
export type Lang = 'vi' | 'en'
export const LANGS: readonly Lang[] = ['vi', 'en']
export const DEFAULT_LANG: Lang = 'vi'

/** Per-device choice, read by the server so the first render is already in the right language. */
export const LANG_COOKIE = 'vs-lang'

export const isLang = (x: unknown): x is Lang => x === 'vi' || x === 'en'

/**
 * The language for a request: the device's saved choice, else the browser's preferred one
 * (Accept-Language) when it is English, else Vietnamese.
 */
export function pickLang(cookie: string | undefined, acceptLanguage: string | null): Lang {
  if (isLang(cookie)) return cookie
  for (const part of (acceptLanguage ?? '').split(',')) {
    const tag = part.trim().slice(0, 2).toLowerCase()
    if (isLang(tag)) return tag
  }
  return DEFAULT_LANG
}

/** One text per language; `en` must have exactly the shape of `vi`. */
export type Texts<V> = { vi: V; en: NoInfer<V> }
export const texts = <V>(t: Texts<V>): Texts<V> => t

/** Vegetable names as printed on the cards (vi) and the English edition's names (en). */
export const VEG_NAMES = texts<Record<VegId, string>>({
  vi: { corn: 'Ngô', eggplant: 'Cà tím', carrot: 'Cà rốt', tomato: 'Cà chua', cabbage: 'Súp lơ' },
  en: { corn: 'Corn', eggplant: 'Eggplant', carrot: 'Carrot', tomato: 'Tomato', cabbage: 'Broccoli' },
})

export const vegName = (id: VegId, lang: Lang): string => VEG_NAMES[lang][id]
