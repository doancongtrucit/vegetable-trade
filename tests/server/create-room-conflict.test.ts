import { describe, it, expect, vi } from 'vitest'

vi.mock('@/server/tokens', async (orig) => ({
  ...(await orig<typeof import('@/server/tokens')>()),
  newRoomCode: () => 'RAU-0000',
}))

import { MemoryStore } from '@/server/memory-store'
import { GameError } from '@/server/errors'
import { createRoom } from '@/server/room-service'

describe('createRoom code exhaustion', () => {
  it('throws CONFLICT when no free code is found', async () => {
    const store = new MemoryStore()
    await createRoom(store)
    await expect(createRoom(store)).rejects.toMatchObject({
      constructor: GameError,
      code: 'CONFLICT',
    })
  })
})
