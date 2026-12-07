'use client'

import { useMemo } from 'react'
import type { HostBackend } from '@/components/host/backend'
import type { RoomRow } from '@/server/store'
import { claimHost, hostAction } from './api'
import { dropHostToken, saveHostToken, useIsHost } from './host-session'
import { getPin } from './local-tokens'

/**
 * Host controls backed by the real API and this device's localStorage. `onRoom` receives the
 * room each action returns, so the board updates at once (see useRoom's applyLocal).
 */
export function useHostBackend(code: string, onRoom?: (room: RoomRow) => void): HostBackend {
  const isHost = useIsHost(code)
  return useMemo(
    () => ({
      isHost,
      send: async (action) => {
        const { room } = await hostAction(code, action)
        onRoom?.(room)
      },
      claim: async (pin) => {
        const { hostToken } = await claimHost(code, pin)
        saveHostToken(code, hostToken)
      },
      dropHost: () => dropHostToken(code),
      getPin: () => getPin(code),
    }),
    [code, isHost, onRoom],
  )
}
