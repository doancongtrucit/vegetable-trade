'use client'

import { useCallback, useEffect, useReducer, useState, useSyncExternalStore } from 'react'
import { Toast, useToast } from '@/components/ui/Toast'
import { clearPlayer, getPlayer } from '@/lib/local-tokens'
import { useMyCounts } from '@/lib/use-my-counts'
import { useRoom } from '@/lib/use-room'
import type { PlayerRow } from '@/server/store'
import { JoinForm } from './JoinForm'
import { PhoneView } from './PhoneView'

type RoomData = ReturnType<typeof useRoom>

const MSG_SAVE_FAILED = 'Không lưu được, thử lại'

function subscribeStorage(onChange: () => void) {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

interface MyViewProps {
  code: string
  data: RoomData
  server: PlayerRow
  onLost: () => void
  onError: () => void
}

/** Joined player: owns the debounced counts editing for one player id. */
function MyView({ code, data, server, onLost, onError }: MyViewProps) {
  const [counts, setCounts] = useMyCounts(code, server, { onForbidden: onLost, onError })
  return (
    <PhoneView
      code={code}
      {...data}
      me={{ row: { ...server, counts }, onCountsChange: setCounts }}
      join={null}
    />
  )
}

/** Live phone page for room `code`: join, then edit counts and follow the game. */
export function PhoneRoom({ code }: { code: string }) {
  const data = useRoom(code)
  const { room, players, status } = data
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  // undefined while hydrating (no localStorage on the server)
  const meId = useSyncExternalStore(
    subscribeStorage,
    () => getPlayer(code)?.playerId ?? null,
    () => undefined,
  )
  // Our own row from the join response, until realtime delivers it.
  const [joined, setJoined] = useState<PlayerRow | null>(null)
  const [toast, showToast] = useToast()

  const listed = meId ? players.find((p) => p.id === meId) : undefined
  const fresh = !listed && joined && joined.id === meId ? joined : undefined
  const server = listed ?? fresh
  // Host deleted us (or the stored id is stale): only trust that once the player list has loaded.
  const lost = status === 'live' && room !== null && !!meId && !server

  const forget = useCallback(() => {
    clearPlayer(code)
    setJoined(null)
    rerender()
  }, [code])

  useEffect(() => {
    // syncs localStorage (external) with the player list, then re-renders to the join form
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (lost) forget()
  }, [lost, forget])

  // Realtime has our row now: drop the join-response fallback so a later delete is noticed.
  // (state adjusted during render, React's pattern for derived resets)
  if (listed && joined) setJoined(null)

  const showError = useCallback(() => showToast(MSG_SAVE_FAILED), [showToast])

  return (
    <>
      {meId && server ? (
        <MyView
          key={meId}
          code={code}
          data={data}
          server={server}
          onLost={forget}
          onError={showError}
        />
      ) : (
        <PhoneView
          code={code}
          {...data}
          me={null}
          join={
            // a stored player we can't see yet (hydrating / reconnecting): don't offer a re-join
            meId !== null ? (
              <p className="text-lg text-ink-soft">Đang tải…</p>
            ) : (
              <JoinForm
                code={code}
                onJoined={(p) => {
                  setJoined(p)
                  rerender()
                }}
              />
            )
          }
        />
      )}
      <Toast msg={toast} />
    </>
  )
}
