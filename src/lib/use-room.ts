'use client'

import { useCallback, useEffect, useState } from 'react'
import type { PlayerRow, RoomRow } from '@/server/store'
import { applyRoom, deletePlayer, upsertPlayer } from './room-state'
import { getSupabaseBrowser } from './supabase-browser'

export type RoomStatus = 'loading' | 'live' | 'reconnecting' | 'not_found'

interface State {
  room: RoomRow | null
  prevRoom: RoomRow | null
  players: PlayerRow[]
  status: RoomStatus
}

const INITIAL: State = { room: null, prevRoom: null, players: [], status: 'loading' }
const RETRY_MS = 3000

/**
 * Realtime view of a room and its players, looked up by join code. `applyLocal` takes a room
 * row this device just got back from the API, so the board does not wait for (or, while
 * realtime is down, miss) the echo; older or equal versions are ignored as usual.
 */
export function useRoom(code: string): State & { applyLocal: (room: RoomRow) => void } {
  const [state, setState] = useState<State>(INITIAL)
  const applyLocal = useCallback((room: RoomRow) => {
    setState((s) => (s.room && s.room.id === room.id ? applyRoom(s, room) : s))
  }, [])

  useEffect(() => {
    const sb = getSupabaseBrowser()
    let cancelled = false
    let channel: ReturnType<typeof sb.channel> | null = null
    let down = false // channel errored/closed
    let catchUp = true // refetch on next SUBSCRIBED (also closes the fetch->subscribe gap)
    let retry: ReturnType<typeof setTimeout> | undefined
    // Fetches may overlap (visibility, reconnect, retry): only the latest one may apply its
    // snapshot, so an older players list can never overwrite a newer one.
    let fetchGen = 0
    // reset when the room code changes
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(INITIAL)

    function failed() {
      setState((s) => ({ ...s, status: 'reconnecting' }))
      clearTimeout(retry)
      retry = setTimeout(() => void fetchAll(), RETRY_MS)
    }

    async function fetchAll() {
      const gen = ++fetchGen
      const stale = () => cancelled || gen !== fetchGen
      const { data: room, error } = await sb.from('rooms').select('*').eq('code', code).maybeSingle()
      if (stale()) return
      if (error) return failed()
      if (!room) return setState((s) => ({ ...s, status: 'not_found' }))
      const { data: players, error: pErr } = await sb
        .from('players')
        .select('*')
        .eq('room_id', room.id)
      if (stale()) return
      if (pErr) return failed()
      setState((s) => ({
        ...applyRoom(s, room as RoomRow),
        players: (players ?? []) as PlayerRow[],
        status: down ? 'reconnecting' : 'live',
      }))
      if (!channel) subscribe(room.id)
    }

    function subscribe(id: string) {
      const onPlayer = (p: { new: unknown }) =>
        setState((s) => ({ ...s, players: upsertPlayer(s.players, p.new as PlayerRow) }))
      channel = sb
        .channel(`room:${id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${id}` },
          (p) => {
            if (p.eventType !== 'DELETE') setState((s) => applyRoom(s, p.new as RoomRow))
          },
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'players', filter: `room_id=eq.${id}` },
          onPlayer,
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'players', filter: `room_id=eq.${id}` },
          onPlayer,
        )
        // DELETE events are unfiltered and (with RLS) carry only `old.id`: match by id.
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'players' }, (p) =>
          setState((s) => {
            const players = deletePlayer(s.players, p.old as Partial<PlayerRow>)
            return players === s.players ? s : { ...s, players }
          }),
        )
        .subscribe((status) => {
          if (cancelled) return
          if (status === 'SUBSCRIBED') {
            down = false
            setState((s) => (s.status === 'reconnecting' ? { ...s, status: 'live' } : s))
            if (catchUp) {
              catchUp = false
              void fetchAll()
            }
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            down = true
            catchUp = true
            setState((s) => ({ ...s, status: 'reconnecting' }))
          }
        })
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') void fetchAll()
    }

    void fetchAll()
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      cancelled = true
      clearTimeout(retry)
      document.removeEventListener('visibilitychange', onVisible)
      if (channel) void sb.removeChannel(channel)
    }
  }, [code])

  return { ...state, applyLocal }
}
