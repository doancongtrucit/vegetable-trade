'use client'

import { useEffect, useState } from 'react'
import type { PlayerRow, RoomRow } from '@/server/store'
import { getSupabaseBrowser } from './supabase-browser'

export type RoomStatus = 'loading' | 'live' | 'reconnecting' | 'not_found'

interface State {
  room: RoomRow | null
  prevRoom: RoomRow | null
  players: PlayerRow[]
  status: RoomStatus
}

const INITIAL: State = { room: null, prevRoom: null, players: [], status: 'loading' }

/** Realtime view of a room and its players, looked up by join code. */
export function useRoom(code: string): State {
  const [state, setState] = useState<State>(INITIAL)

  useEffect(() => {
    const sb = getSupabaseBrowser()
    let cancelled = false
    let channel: ReturnType<typeof sb.channel> | null = null
    let wasDown = false
    setState(INITIAL)

    const applyRoom = (next: RoomRow) =>
      setState((s) =>
        s.room && next.version < s.room.version ? s : { ...s, prevRoom: s.room, room: next },
      )

    async function fetchAll(): Promise<RoomRow | null> {
      const { data: room } = await sb.from('rooms').select('*').eq('code', code).maybeSingle()
      if (cancelled) return null
      if (!room) {
        setState((s) => ({ ...s, status: 'not_found' }))
        return null
      }
      const { data: players } = await sb.from('players').select('*').eq('room_id', room.id)
      if (cancelled) return null
      setState((s) => ({
        room: s.room && room.version < s.room.version ? s.room : (room as RoomRow),
        prevRoom: s.room && s.room.version !== room.version ? s.room : s.prevRoom,
        players: (players ?? []) as PlayerRow[],
        status: s.status === 'reconnecting' ? s.status : 'live',
      }))
      return room as RoomRow
    }

    function subscribe(id: string) {
      channel = sb
        .channel(`room:${id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${id}` },
          (p) => {
            if (p.eventType !== 'DELETE') applyRoom(p.new as RoomRow)
          },
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'players', filter: `room_id=eq.${id}` },
          (p) => {
            setState((s) => {
              if (p.eventType === 'DELETE') {
                const old = p.old as Partial<PlayerRow>
                return { ...s, players: s.players.filter((x) => x.id !== old.id) }
              }
              const row = p.new as PlayerRow
              const rest = s.players.filter((x) => x.id !== row.id)
              return { ...s, players: [...rest, row] }
            })
          },
        )
        .subscribe((status) => {
          if (cancelled) return
          if (status === 'SUBSCRIBED') {
            setState((s) => ({ ...s, status: 'live' }))
            if (wasDown) {
              wasDown = false
              void fetchAll()
            }
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            wasDown = true
            setState((s) => ({ ...s, status: 'reconnecting' }))
          }
        })
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') void fetchAll()
    }

    void fetchAll().then((room) => {
      if (!room || cancelled) return
      subscribe(room.id)
    })
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      if (channel) void sb.removeChannel(channel)
    }
  }, [code])

  return state
}
