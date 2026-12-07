'use client'

import { useSyncExternalStore } from 'react'
import { clearHostToken, getHostToken, setHostToken } from './local-tokens'

const EVENT = 'vs:host-change'

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

/** True when this device holds a host token for the room (false during SSR). */
export function useIsHost(code: string): boolean {
  return useSyncExternalStore(
    subscribe,
    () => getHostToken(code) !== null,
    () => false,
  )
}

export function saveHostToken(code: string, token: string): void {
  setHostToken(code, token)
  window.dispatchEvent(new Event(EVENT))
}

export function dropHostToken(code: string): void {
  clearHostToken(code)
  window.dispatchEvent(new Event(EVENT))
}
