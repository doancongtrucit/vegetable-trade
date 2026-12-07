import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { zeroRecord } from '@/game/vegetables'
import { clampCount, createCountsSaver, pickCounts } from '@/lib/counts-sync'

const rec = (tomato: number) => ({ ...zeroRecord(), tomato })
const row = (tomato: number, updated_at: string) => ({ counts: rec(tomato), updated_at })

describe('clampCount', () => {
  it('clamps to 0..45 and rounds down', () => {
    expect(clampCount(-1)).toBe(0)
    expect(clampCount(46)).toBe(45)
    expect(clampCount(3.7)).toBe(3)
    expect(clampCount(Number.NaN)).toBe(0)
  })
})

describe('pickCounts', () => {
  const server = row(1, '2026-12-07T10:00:00.000Z')
  it('prefers unsaved local edits', () => {
    expect(pickCounts(server, rec(5), null)).toEqual(rec(5))
  })
  it('uses the save response while the realtime row is older', () => {
    expect(pickCounts(server, null, row(4, '2026-12-07T10:00:01.000Z'))).toEqual(rec(4))
  })
  it('uses the realtime row once it catches up or is newer (e.g. host edit)', () => {
    expect(pickCounts(row(4, '2026-12-07T10:00:01.000Z'), null, row(4, '2026-12-07T10:00:01.000Z'))).toEqual(rec(4))
    expect(pickCounts(row(9, '2026-12-07T10:00:05+00:00'), null, row(4, '2026-12-07T10:00:01.000Z'))).toEqual(rec(9))
  })
  it('falls back to zeros with no row', () => {
    expect(pickCounts(undefined, null, null)).toEqual(zeroRecord())
  })
})

describe('createCountsSaver', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  function setup(save = vi.fn(async (v: number) => v * 10)) {
    const onSaved = vi.fn()
    const onError = vi.fn()
    const saver = createCountsSaver(save, { onSaved, onError }, 400)
    return { save, onSaved, onError, saver }
  }

  it('debounces: only the last value within 400 ms is saved', async () => {
    const { save, onSaved, saver } = setup()
    saver.push(1)
    await vi.advanceTimersByTimeAsync(300)
    saver.push(2)
    await vi.advanceTimersByTimeAsync(399)
    expect(save).not.toHaveBeenCalled()
    expect(saver.busy()).toBe(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith(2)
    expect(onSaved).toHaveBeenCalledWith(20, true)
    expect(saver.busy()).toBe(false)
  })

  it('never runs two saves at once; edits during a save are sent after it', async () => {
    let resolve!: (v: number) => void
    const save = vi.fn(() => new Promise<number>((r) => (resolve = r)))
    const { onSaved, saver } = setup(save)
    saver.push(1)
    await vi.advanceTimersByTimeAsync(400)
    saver.push(2)
    await vi.advanceTimersByTimeAsync(400)
    expect(save).toHaveBeenCalledTimes(1)
    resolve(10)
    await vi.advanceTimersByTimeAsync(0)
    expect(onSaved).toHaveBeenLastCalledWith(10, false) // more to send: not idle
    expect(save).toHaveBeenCalledTimes(2)
    expect(save).toHaveBeenLastCalledWith(2)
    resolve(20)
    await vi.advanceTimersByTimeAsync(0)
    expect(onSaved).toHaveBeenLastCalledWith(20, true)
  })

  it('flush sends the pending value immediately', async () => {
    const { save, saver } = setup()
    saver.push(7)
    saver.flush()
    expect(save).toHaveBeenCalledWith(7)
    await vi.advanceTimersByTimeAsync(1000)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('flush with nothing pending does nothing', () => {
    const { save, saver } = setup()
    saver.flush()
    expect(save).not.toHaveBeenCalled()
  })

  it('reports errors with the idle flag', async () => {
    const save = vi.fn(async () => {
      throw new Error('FORBIDDEN')
    })
    const { onError, saver } = setup(save)
    saver.push(1)
    await vi.advanceTimersByTimeAsync(400)
    expect(onError).toHaveBeenCalledWith(new Error('FORBIDDEN'), true)
  })
})
