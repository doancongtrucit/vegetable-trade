import 'server-only'
import { cookies, headers } from 'next/headers'
import { LANG_COOKIE, type Lang, pickLang } from './lang'

/** The request's language (Server Components, metadata). */
export async function getLang(): Promise<Lang> {
  const [c, h] = await Promise.all([cookies(), headers()])
  return pickLang(c.get(LANG_COOKIE)?.value, h.get('accept-language'))
}
