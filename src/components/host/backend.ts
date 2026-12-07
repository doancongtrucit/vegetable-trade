import type { HostAction } from '@/server/room-service'
import type { PlayerRow } from '@/server/store'

/**
 * What the host controls need from the outside world. The real board wires this to
 * api.ts + localStorage; the dev preview wires it to an in-memory fake.
 * Every async method rejects with Error(code) on failure.
 */
export interface HostBackend {
  /** This device holds a host token. */
  isHost: boolean
  send(action: HostAction): Promise<void>
  /** Exchange the room PIN for a host token on this device. */
  claim(pin: string): Promise<void>
  /** Forget this device's host token (it was replaced elsewhere). */
  dropHost(): void
  /** The room PIN if this device created the room, else null. */
  getPin(): string | null
  /** Join as a player from the tablet ("Tôi cũng chơi"); defaults to the real api. */
  join?: (name: string) => Promise<PlayerRow>
}
