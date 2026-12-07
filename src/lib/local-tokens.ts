export interface StoredPlayer {
  playerId: string
  playerToken: string
}

function read(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // storage unavailable (private mode / quota): ignore
  }
}

function remove(key: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(key)
  } catch {
    // ignore
  }
}

export const getHostToken = (code: string): string | null => read(`vs:host:${code}`)
export const setHostToken = (code: string, token: string): void => write(`vs:host:${code}`, token)
export const clearHostToken = (code: string): void => remove(`vs:host:${code}`)

export const getPin = (code: string): string | null => read(`vs:pin:${code}`)
export const setPin = (code: string, pin: string): void => write(`vs:pin:${code}`, pin)

export function getPlayer(code: string): StoredPlayer | null {
  const raw = read(`vs:player:${code}`)
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<StoredPlayer> | null
    if (v && typeof v.playerId === 'string' && typeof v.playerToken === 'string') {
      return { playerId: v.playerId, playerToken: v.playerToken }
    }
  } catch {
    // corrupt value
  }
  return null
}
export const setPlayer = (code: string, v: StoredPlayer): void =>
  write(`vs:player:${code}`, JSON.stringify(v))
export const clearPlayer = (code: string): void => remove(`vs:player:${code}`)
