'use client'

import { useMemo } from 'react'
import type { HostBackend } from '@/components/host/backend'
import { claimHost, hostAction } from './api'
import { dropHostToken, saveHostToken, useIsHost } from './host-session'
import { getPin } from './local-tokens'

/** Host controls backed by the real API and this device's localStorage. */
export function useHostBackend(code: string): HostBackend {
  const isHost = useIsHost(code)
  return useMemo(
    () => ({
      isHost,
      send: async (action) => {
        await hostAction(code, action)
      },
      claim: async (pin) => {
        const { hostToken } = await claimHost(code, pin)
        saveHostToken(code, hostToken)
      },
      dropHost: () => dropHostToken(code),
      getPin: () => getPin(code),
    }),
    [code, isHost],
  )
}
