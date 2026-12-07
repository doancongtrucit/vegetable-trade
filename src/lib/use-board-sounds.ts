'use client'

import { useEffect, useRef } from 'react'
import { VEG_IDS } from '@/game/vegetables'
import { crashedVegs } from '@/lib/price-diff'
import { installAudioUnlock, sfx } from '@/lib/sfx'
import type { PlayerRow, RoomRow } from '@/server/store'

/**
 * Sounds on the shared board for live room updates: game start, a round landing (coin, or the
 * crash sound if something crashed), undo, a new player joining, and the end-of-game fanfare.
 * The first snapshot after loading is silent. Also unlocks audio on the first tap anywhere,
 * since these sounds start from realtime updates rather than from a gesture.
 */
export function useBoardSounds(prevRoom: RoomRow | null, room: RoomRow | null, players: PlayerRow[]) {
  const version = room?.version ?? null
  const seenPlayers = useRef<number | null>(null)

  useEffect(() => installAudioUnlock(), [])

  useEffect(() => {
    if (!room || !prevRoom || prevRoom.version === room.version) return
    if (prevRoom.status !== 'finished' && room.status === 'finished') return sfx.finish()
    if (prevRoom.status === 'setup' && room.status === 'playing') return sfx.start()
    if (room.round > prevRoom.round) {
      if (crashedVegs(prevRoom, room).length > 0) return sfx.crash()
      if (VEG_IDS.some((id) => room.prices[id] > prevRoom.prices[id])) return sfx.rise()
      return sfx.round()
    }
    if (room.round < prevRoom.round) return sfx.undo()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one sound per room version
  }, [version])

  // Counted only once the room is loaded, so the initial player list is not a "join".
  const count = room ? players.length : null
  useEffect(() => {
    if (count === null) return
    const before = seenPlayers.current
    seenPlayers.current = count
    if (before !== null && count > before) sfx.join()
  }, [count])
}
