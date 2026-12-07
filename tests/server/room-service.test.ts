import { describe, it, expect, beforeEach, vi } from 'vitest'
import { MemoryStore } from '@/server/memory-store'
import { GameError, httpStatus } from '@/server/errors'
import { hash } from '@/server/tokens'
import {
  createRoom,
  claimHost,
  hostAction,
  joinAsPlayer,
  updateOwnPlayer,
  type HostAction,
} from '@/server/room-service'
import type { VegRecord } from '@/game/vegetables'

const rec = (tomato = 0, carrot = 0, cabbage = 0, corn = 0, eggplant = 0): VegRecord => ({
  tomato,
  carrot,
  cabbage,
  corn,
  eggplant,
})

async function code(p: Promise<unknown>): Promise<string | undefined> {
  try {
    await p
  } catch (e) {
    if (e instanceof GameError) return e.code
    throw e
  }
  return undefined
}

let store: MemoryStore
let roomCode: string
let token: string
let pin: string

beforeEach(async () => {
  store = new MemoryStore()
  const r = await createRoom(store)
  roomCode = r.room.code
  token = r.hostToken
  pin = r.pin
})

const START: HostAction = { type: 'start', totalRounds: 6, turnOrder: [] }

/** Started game whose prices were moved (directly in the store) to 4,0,1,2,3. */
async function started() {
  const r = await hostAction(store, roomCode, token, START)
  const prices = rec(4, 0, 1, 2, 3)
  await store.updateRoom(r.id, r.version, { prices, history: [prices] })
  return (await store.getRoomByCode(roomCode))!
}

describe('errors', () => {
  it('maps codes to http status', () => {
    expect(httpStatus('NOT_FOUND')).toBe(404)
    expect(httpStatus('FORBIDDEN')).toBe(403)
    expect(httpStatus('BAD_REQUEST')).toBe(400)
    expect(httpStatus('CONFLICT')).toBe(409)
    expect(httpStatus('NOTHING_TO_UNDO')).toBe(409)
    expect(httpStatus('WRONG_STATUS')).toBe(409)
  })
})

describe('createRoom / claimHost', () => {
  it('creating a room deletes rooms idle for more than 7 days (players too)', async () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date('2026-12-01T10:00:00Z'))
      const old = await createRoom(store)
      await joinAsPlayer(store, old.room.code, 'An')
      vi.setSystemTime(new Date('2026-12-05T10:00:00Z'))
      const recent = await createRoom(store)
      vi.setSystemTime(new Date('2026-12-08T10:00:01Z'))
      await createRoom(store)
      expect(await store.getRoomByCode(old.room.code)).toBeNull()
      expect(await store.listPlayers(old.room.id)).toEqual([])
      expect(await store.getRoomByCode(recent.room.code)).not.toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it('creates a setup room and stores only hashes', async () => {
    const r = await createRoom(store)
    expect(r.room.status).toBe('setup')
    expect(r.room.round).toBe(0)
    expect(r.room.code).toMatch(/^RAU-\d{4}$/)
    expect(r.pin).toMatch(/^\d{4}$/)
    const s = await store.getSecrets(r.room.id)
    expect(s.host_token_hash).toBe(hash(r.hostToken))
    expect(s.pin_hash).toBe(hash(r.pin))
    expect(s.host_token_hash).not.toBe(r.hostToken)
    expect(s.pin_hash).not.toBe(r.pin)
  })

  it('claimHost rules', async () => {
    const wrongPin = pin === '0000' ? '1111' : '0000'
    expect(await code(claimHost(store, roomCode, wrongPin))).toBe('FORBIDDEN')
    expect(await code(claimHost(store, 'RAU-xxxx', pin))).toBe('NOT_FOUND')
    const { hostToken } = await claimHost(store, roomCode, pin)
    expect(hostToken).not.toBe(token)
    await hostAction(store, roomCode, hostToken, { type: 'setCrashTo', value: 1 })
    expect(await code(hostAction(store, roomCode, token, { type: 'setCrashTo', value: 0 }))).toBe(
      'FORBIDDEN',
    )
  })

  it('hostAction unknown room -> NOT_FOUND', async () => {
    expect(await code(hostAction(store, 'RAU-xxxx', token, { type: 'undo' }))).toBe('NOT_FOUND')
  })
})

describe('setup actions', () => {
  it('start: prices 0, chosen rounds and turn order; only once', async () => {
    const { player: a } = await joinAsPlayer(store, roomCode, 'An')
    const { player: b } = await joinAsPlayer(store, roomCode, 'Bình')
    const room = await hostAction(store, roomCode, token, {
      type: 'start',
      totalRounds: 2,
      turnOrder: [b.id, a.id],
    })
    expect(room).toMatchObject({ status: 'playing', round: 0, prices: rec(), total_rounds: 2 })
    expect(room.turn_order).toEqual([b.id, a.id])
    expect(await store.getRoomByCode(roomCode)).toMatchObject({
      total_rounds: 2,
      turn_order: [b.id, a.id],
      history: [rec()],
    })
    expect(await code(hostAction(store, roomCode, token, START))).toBe('WRONG_STATUS')
  })

  it('start validates the number of rounds and the turn order', async () => {
    const { player } = await joinAsPlayer(store, roomCode, 'An')
    const bad = async (totalRounds: number, turnOrder: string[]) =>
      code(hostAction(store, roomCode, token, { type: 'start', totalRounds, turnOrder }))
    expect(await bad(1, [])).toBe('BAD_REQUEST')
    expect(await bad(11, [])).toBe('BAD_REQUEST')
    expect(await bad(2.5, [])).toBe('BAD_REQUEST')
    expect(await bad(3, ['someone-else'])).toBe('BAD_REQUEST')
    expect(await bad(3, [player.id, player.id])).toBe('BAD_REQUEST')
    expect((await store.getRoomByCode(roomCode))!.status).toBe('setup')
  })

  it('the game finishes after the chosen number of rounds', async () => {
    let room = await hostAction(store, roomCode, token, { type: 'start', totalRounds: 2, turnOrder: [] })
    for (let i = 0; i < 2; i++) {
      room = await hostAction(store, roomCode, token, {
        type: 'confirmRound',
        increments: rec(),
        expectedVersion: room.version,
      })
    }
    expect(room).toMatchObject({ status: 'finished', round: 2 })
  })

  it('start with market mode; manual prices then cannot be 4', async () => {
    const room = await hostAction(store, roomCode, token, { ...START, marketMode: true })
    expect(room.market_mode).toBe(true)
    expect((await store.getRoomByCode(roomCode))!.market_mode).toBe(true)
    expect(
      await code(hostAction(store, roomCode, token, { type: 'manual', prices: rec(4) })),
    ).toBe('BAD_REQUEST')
    const ok = await hostAction(store, roomCode, token, { type: 'manual', prices: rec(5, 3) })
    expect(ok.prices).toEqual(rec(5, 3))
  })

  it('a new room is not in market mode', async () => {
    expect((await store.getRoomByCode(roomCode))!.market_mode).toBe(false)
  })

  it('setCrashTo validates', async () => {
    const room = await hostAction(store, roomCode, token, { type: 'setCrashTo', value: 1 })
    expect(room.crash_to).toBe(1)
    expect(
      await code(hostAction(store, roomCode, token, { type: 'setCrashTo', value: 2 as 0 })),
    ).toBe('BAD_REQUEST')
  })
})

describe('rounds', () => {
  it('confirmRound before start -> WRONG_STATUS', async () => {
    const room = (await store.getRoomByCode(roomCode))!
    expect(
      await code(
        hostAction(store, roomCode, token, {
          type: 'confirmRound',
          increments: rec(1),
          expectedVersion: room.version,
        }),
      ),
    ).toBe('WRONG_STATUS')
  })

  it('applies increments and records a crash', async () => {
    const r = await started()
    const room = await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(3),
      expectedVersion: r.version,
    })
    expect(room.prices.tomato).toBe(1)
    expect(room.round).toBe(1)
    const ev = (await store.lastActiveEvent(room.id))!
    expect(ev.kind).toBe('round')
    expect(ev.crashes!.tomato).toBe(1)
    expect(ev.before.tomato).toBe(4)
    expect(room.last_crashes).toEqual(rec(1))
    expect((await store.getRoomByCode(roomCode))!.last_crashes).toEqual(rec(1))
  })

  it('a tornado round does not crash: the price stays at the ceiling', async () => {
    const r = await started() // tomato at 4
    const room = await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(3),
      expectedVersion: r.version,
      tornado: true,
    })
    expect(room.prices.tomato).toBe(5)
    expect(room.last_crashes).toEqual(rec())
  })

  it('last_crashes is cleared by undo, manual and setup writes', async () => {
    const r = await started()
    expect(r.last_crashes).toBeNull()
    await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(3),
      expectedVersion: r.version,
    })
    // A second tap made while looking at the old board must not undo another round.
    const stale = r.version
    const undone = await hostAction(store, roomCode, token, { type: 'undo' })
    expect(undone.last_crashes).toBeNull()
    expect(await code(hostAction(store, roomCode, token, { type: 'undo', expectedVersion: stale + 1 }))).toBe(
      'CONFLICT',
    )
    expect(
      await code(hostAction(store, roomCode, token, { type: 'manual', prices: rec(), expectedVersion: stale })),
    ).toBe('CONFLICT')
    expect((await store.getRoomByCode(roomCode))!.last_crashes).toBeNull()
    await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(3),
      expectedVersion: undone.version,
    })
    const manual = await hostAction(store, roomCode, token, { type: 'manual', prices: rec() })
    expect(manual.last_crashes).toBeNull()
    expect((await store.getRoomByCode(roomCode))!.last_crashes).toBeNull()
  })

  it('rejects invalid increments', async () => {
    const r = await started()
    expect(
      await code(
        hostAction(store, roomCode, token, {
          type: 'confirmRound',
          increments: rec(11),
          expectedVersion: r.version,
        }),
      ),
    ).toBe('BAD_REQUEST')
  })

  it('same expectedVersion twice -> CONFLICT', async () => {
    const r = await started()
    const action = { type: 'confirmRound' as const, increments: rec(3), expectedVersion: r.version }
    await hostAction(store, roomCode, token, action)
    expect(await code(hostAction(store, roomCode, token, action))).toBe('CONFLICT')
    expect((await store.getRoomByCode(roomCode))!.round).toBe(1)
  })

  it('six rounds finish; extra confirm WRONG_STATUS; undo -> playing round 5', async () => {
    let room = await started()
    for (let i = 0; i < 6; i++) {
      room = await hostAction(store, roomCode, token, {
        type: 'confirmRound',
        increments: rec(1),
        expectedVersion: room.version,
      })
    }
    expect(room.status).toBe('finished')
    expect(room.round).toBe(6)
    expect(
      await code(
        hostAction(store, roomCode, token, {
          type: 'confirmRound',
          increments: rec(1),
          expectedVersion: room.version,
        }),
      ),
    ).toBe('WRONG_STATUS')
    const u = await hostAction(store, roomCode, token, { type: 'undo' })
    expect(u.status).toBe('playing')
    expect(u.round).toBe(5)
  })
})

describe('undo / manual / newGame', () => {
  it('undo right after start -> NOTHING_TO_UNDO', async () => {
    await started()
    expect(await code(hostAction(store, roomCode, token, { type: 'undo' }))).toBe(
      'NOTHING_TO_UNDO',
    )
  })

  it('manual then undo restores prices, round unchanged', async () => {
    const r = await started()
    const m = await hostAction(store, roomCode, token, { type: 'manual', prices: rec(0, 0, 0, 0, 0) })
    expect(m.prices).toEqual(rec())
    const u = await hostAction(store, roomCode, token, { type: 'undo' })
    expect(u.prices).toEqual(r.prices)
    expect(u.round).toBe(0)
    expect(await code(hostAction(store, roomCode, token, { type: 'undo' }))).toBe('NOTHING_TO_UNDO')
  })

  it('manual not allowed in setup', async () => {
    expect(
      await code(hostAction(store, roomCode, token, { type: 'manual', prices: rec() })),
    ).toBe('WRONG_STATUS')
  })

  it('newGame resets, keeps players with zero counts, clears events', async () => {
    const { player } = await joinAsPlayer(store, roomCode, 'An')
    await hostAction(store, roomCode, token, {
      type: 'updatePlayer',
      playerId: player.id,
      counts: rec(1, 2, 3, 4, 5),
    })
    const r = await started()
    await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(1),
      expectedVersion: r.version,
    })
    const before = (await store.getRoomByCode(roomCode))!
    const room = await hostAction(store, roomCode, token, { type: 'newGame' })
    expect(room.status).toBe('setup')
    expect(room.round).toBe(0)
    expect(room.last_crashes).toBeNull()
    expect(room.version).toBe(before.version + 1)
    expect(await store.getRoomByCode(roomCode)).toMatchObject({
      status: 'setup',
      round: 0,
      prices: room.prices,
      last_crashes: null,
      version: room.version,
    })
    const players = await store.listPlayers(room.id)
    expect(players).toHaveLength(1)
    expect(players[0].counts).toEqual(rec())
    expect(await code(hostAction(store, roomCode, token, { type: 'undo' }))).toBe('NOTHING_TO_UNDO')
  })
})

describe('players', () => {
  it('joinAsPlayer name rules', async () => {
    const { player, playerToken } = await joinAsPlayer(store, roomCode, '  An  ')
    expect(player.name).toBe('An')
    expect(playerToken.length).toBeGreaterThan(20)
    expect(await code(joinAsPlayer(store, roomCode, '   '))).toBe('BAD_REQUEST')
    expect(await code(joinAsPlayer(store, roomCode, 'x'.repeat(21)))).toBe('BAD_REQUEST')
    expect(await code(joinAsPlayer(store, 'RAU-xxxx', 'An'))).toBe('NOT_FOUND')
  })

  it('rejects empty player patches', async () => {
    const { player, playerToken } = await joinAsPlayer(store, roomCode, 'An')
    expect(await code(updateOwnPlayer(store, roomCode, player.id, playerToken, {}))).toBe(
      'BAD_REQUEST',
    )
    expect(
      await code(
        hostAction(store, roomCode, token, { type: 'updatePlayer', playerId: player.id }),
      ),
    ).toBe('BAD_REQUEST')
  })

  it('updateOwnPlayer validates counts and token', async () => {
    const { player, playerToken } = await joinAsPlayer(store, roomCode, 'An')
    const ok = await updateOwnPlayer(store, roomCode, player.id, playerToken, {
      counts: rec(1, 2, 3, 4, 5),
    })
    expect(ok.counts).toEqual(rec(1, 2, 3, 4, 5))
    const bad: unknown[] = [
      rec(-1),
      rec(2.5),
      rec(46),
      { tomato: 1, carrot: 1, cabbage: 1, corn: 1 },
    ]
    for (const c of bad) {
      expect(
        await code(
          updateOwnPlayer(store, roomCode, player.id, playerToken, { counts: c as VegRecord }),
        ),
      ).toBe('BAD_REQUEST')
    }
    expect((await store.listPlayers(ok.room_id))[0].counts).toEqual(rec(1, 2, 3, 4, 5))
    expect(await code(updateOwnPlayer(store, roomCode, player.id, 'wrong', { name: 'B' }))).toBe(
      'FORBIDDEN',
    )
    const renamed = await updateOwnPlayer(store, roomCode, player.id, playerToken, { name: ' Bo ' })
    expect(renamed.name).toBe('Bo')
  })

  it('player of another room is NOT_FOUND', async () => {
    const other = await createRoom(store)
    const { player } = await joinAsPlayer(store, other.room.code, 'Z')
    expect(await code(updateOwnPlayer(store, roomCode, player.id, 'x', { name: 'Q' }))).toBe(
      'NOT_FOUND',
    )
  })

  it('host add/update/delete without token; 7th player allowed; room scoping', async () => {
    for (let i = 0; i < 7; i++) {
      await hostAction(store, roomCode, token, { type: 'addPlayer', name: `P${i}` })
    }
    const room = (await store.getRoomByCode(roomCode))!
    const players = await store.listPlayers(room.id)
    expect(players).toHaveLength(7)
    await hostAction(store, roomCode, token, {
      type: 'updatePlayer',
      playerId: players[0].id,
      name: 'Zed',
      counts: rec(1, 1, 1, 1, 1),
    })
    expect((await store.listPlayers(room.id))[0].name).toBe('Zed')
    await hostAction(store, roomCode, token, { type: 'deletePlayer', playerId: players[0].id })
    expect(await store.listPlayers(room.id)).toHaveLength(6)

    const other = await createRoom(store)
    const { player: foreign } = await joinAsPlayer(store, other.room.code, 'F')
    expect(
      await code(hostAction(store, roomCode, token, { type: 'deletePlayer', playerId: foreign.id })),
    ).toBe('NOT_FOUND')
    expect(
      await code(
        hostAction(store, roomCode, token, { type: 'updatePlayer', playerId: foreign.id, name: 'X' }),
      ),
    ).toBe('NOT_FOUND')
  })
})

describe('atomic room + event writes', () => {
  it('confirmRound writes the event together with the room version bump', async () => {
    const r = await started()
    const room = await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(1),
      expectedVersion: r.version,
    })
    expect(room.version).toBe(r.version + 1)
    expect((await store.getRoomByCode(roomCode))!.version).toBe(room.version)
    expect((await store.lastActiveEvent(room.id))!.after).toEqual(room.prices)
  })

  it('version-mismatched store writes change nothing', async () => {
    const r = await started()
    const room = await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(1),
      expectedVersion: r.version,
    })
    const ev = (await store.lastActiveEvent(room.id))!
    const ok = await store.updateRoomAndMarkUndone(room.id, room.version - 1, { round: 0 }, ev.id)
    expect(ok).toBe(false)
    expect((await store.lastActiveEvent(room.id))!.id).toBe(ev.id)
    const none = await store.updateRoomWithEvent(
      room.id,
      room.version - 1,
      { round: 9 },
      { kind: 'manual', before: room.prices, after: room.prices, increments: null, crashes: null },
    )
    expect(none).toBeNull()
    expect((await store.lastActiveEvent(room.id))!.id).toBe(ev.id)
    expect((await store.getRoomByCode(roomCode))!.round).toBe(1)
    const u = await hostAction(store, roomCode, token, { type: 'undo' })
    expect(u.round).toBe(0)
  })

  it('newGame with a stale version changes nothing', async () => {
    const { player } = await joinAsPlayer(store, roomCode, 'An')
    await hostAction(store, roomCode, token, {
      type: 'updatePlayer',
      playerId: player.id,
      counts: rec(1, 2, 3, 4, 5),
    })
    const r = await started()
    const room = await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(1),
      expectedVersion: r.version,
    })
    const ok = await store.newGame(room.id, room.version - 1, rec())
    expect(ok).toBe(false)
    expect(await store.getRoomByCode(roomCode)).toMatchObject({ round: 1, version: room.version })
    expect((await store.lastActiveEvent(room.id))!.kind).toBe('round')
    expect((await store.listPlayers(room.id))[0].counts).toEqual(rec(1, 2, 3, 4, 5))
  })
})

describe('starting prices and price history', () => {
  it('a new room starts with every price at 0 and no history', async () => {
    const room = (await store.getRoomByCode(roomCode))!
    expect(room.prices).toEqual(rec())
    expect(room.history).toEqual([])
  })

  it('start records the starting prices; rounds append, manual edits move the last point', async () => {
    const s = await started()
    expect(s.history).toEqual([rec(4, 0, 1, 2, 3)])
    const r1 = await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(2, 1),
      expectedVersion: s.version,
    })
    expect(r1.history).toEqual([rec(4, 0, 1, 2, 3), rec(0, 1, 1, 2, 3)]) // tomato crashed
    const m = await hostAction(store, roomCode, token, {
      type: 'manual',
      prices: rec(5, 1, 1, 2, 3),
    })
    expect(m.history).toEqual([rec(4, 0, 1, 2, 3), rec(5, 1, 1, 2, 3)])
    expect((await store.getRoomByCode(roomCode))!.history).toEqual(m.history)
  })

  it('undo of a manual edit restores the point; undo of a round drops it', async () => {
    const s = await started()
    const r1 = await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(0, 1),
      expectedVersion: s.version,
    })
    await hostAction(store, roomCode, token, { type: 'manual', prices: rec() })
    const u1 = await hostAction(store, roomCode, token, { type: 'undo' })
    expect(u1.history).toEqual(r1.history)
    const u2 = await hostAction(store, roomCode, token, { type: 'undo' })
    expect(u2.history).toEqual([rec(4, 0, 1, 2, 3)])
    expect((await store.getRoomByCode(roomCode))!.history).toEqual(u2.history)
  })

  it('newGame puts every price back to 0 and clears the history', async () => {
    const s = await started()
    await hostAction(store, roomCode, token, {
      type: 'confirmRound',
      increments: rec(1, 1, 1, 1, 1),
      expectedVersion: s.version,
    })
    const room = await hostAction(store, roomCode, token, { type: 'newGame' })
    expect(room.prices).toEqual(rec())
    expect(room.history).toEqual([])
    expect(await store.getRoomByCode(roomCode)).toMatchObject({ prices: rec(), history: [] })
  })
})
