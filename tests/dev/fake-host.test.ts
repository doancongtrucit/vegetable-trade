import { describe, expect, it } from 'vitest'
import { fakeHostAction, type FakeRoomState } from '@/app/dev/board/fake-host'
import { TOTAL_ROUNDS } from '@/game/engine'
import { zeroRecord } from '@/game/vegetables'

const initial = (): FakeRoomState => ({
  room: {
    id: 'r',
    code: 'RAU-0420',
    status: 'setup',
    round: 0,
    prices: { tomato: 4, carrot: 1, cabbage: 3, corn: 0, eggplant: 2 },
    crash_to: 0,
    last_crashes: null,
    history: [],
    total_rounds: 6,
    turn_order: [],
    market_mode: false,
    version: 1,
    updated_at: '',
  },
  prevRoom: null,
  players: [],
  undoStack: [],
  hostValid: true,
  seq: 0,
})

const thrown = (fn: () => unknown) => {
  try {
    fn()
  } catch (e) {
    return (e as Error).message
  }
  return null
}

describe('fakeHostAction (dev preview)', () => {
  it('plays a round with the engine and undoes it', () => {
    let s = fakeHostAction(initial(), { type: 'start', totalRounds: 6, turnOrder: [] })
    expect(s.room.prices).toEqual(zeroRecord()) // every game starts at 0
    s = fakeHostAction(s, { type: 'manual', prices: { ...zeroRecord(), tomato: 4 } })
    s = fakeHostAction(s, {
      type: 'confirmRound',
      increments: { ...zeroRecord(), tomato: 2 },
      expectedVersion: s.room.version,
    })
    expect(s.room.prices.tomato).toBe(0) // 4 -> 5 -> crash 0
    expect(s.room.round).toBe(1)
    expect(s.room.last_crashes?.tomato).toBe(1)
    s = fakeHostAction(s, { type: 'undo' })
    expect(s.room.last_crashes).toBeNull()
    expect(s.room.prices.tomato).toBe(4)
    expect(s.room.round).toBe(0)
    s = fakeHostAction(s, { type: 'undo' }) // the manual edit
    expect(s.room.prices.tomato).toBe(0)
    expect(thrown(() => fakeHostAction(s, { type: 'undo' }))).toBe('NOTHING_TO_UNDO')
  })

  it('rejects a stale expectedVersion (double tap)', () => {
    const s = fakeHostAction(initial(), { type: 'start', totalRounds: 6, turnOrder: [] })
    const v = s.room.version
    const once = fakeHostAction(s, { type: 'confirmRound', increments: zeroRecord(), expectedVersion: v })
    expect(
      thrown(() =>
        fakeHostAction(once, { type: 'confirmRound', increments: zeroRecord(), expectedVersion: v }),
      ),
    ).toBe('CONFLICT')
  })

  it('finishes after the last round', () => {
    let s = fakeHostAction(initial(), { type: 'start', totalRounds: 6, turnOrder: [] })
    for (let i = 0; i < TOTAL_ROUNDS; i++) {
      s = fakeHostAction(s, {
        type: 'confirmRound',
        increments: zeroRecord(),
        expectedVersion: s.room.version,
      })
    }
    expect(s.room.status).toBe('finished')
    expect(thrown(() => fakeHostAction(s, { type: 'start', totalRounds: 6, turnOrder: [] }))).toBe('WRONG_STATUS')
  })

  it('throws FORBIDDEN once host was claimed elsewhere', () => {
    expect(thrown(() => fakeHostAction({ ...initial(), hostValid: false }, { type: 'undo' }))).toBe(
      'FORBIDDEN',
    )
  })

  it('new game resets round, history and counts but keeps players', () => {
    let s = fakeHostAction(initial(), { type: 'addPlayer', name: ' An ' })
    const id = s.players[0].id
    s = fakeHostAction(s, { type: 'updatePlayer', playerId: id, counts: { ...zeroRecord(), corn: 3 } })
    s = fakeHostAction(s, { type: 'start', totalRounds: 6, turnOrder: [] })
    s = fakeHostAction(s, { type: 'newGame' })
    expect(s.room.status).toBe('setup')
    expect(s.undoStack).toEqual([])
    expect(s.room.history).toEqual([])
    expect(s.room.prices).toEqual(zeroRecord())
    expect(s.players).toHaveLength(1)
    expect(s.players[0].name).toBe('An')
    expect(s.players[0].counts).toEqual(zeroRecord())
  })
})
