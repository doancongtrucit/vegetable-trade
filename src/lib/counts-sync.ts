import { zeroRecord, type VegRecord } from '@/game/vegetables'
import { MAX_CARD_COUNT } from './host-ui'

/** Card count clamped to the server's limits (integer 0..MAX_CARD_COUNT). */
export function clampCount(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.min(MAX_CARD_COUNT, Math.max(0, Math.floor(n)))
}

interface CountsRow {
  counts: VegRecord
  updated_at: string
}

const time = (iso: string) => {
  const t = Date.parse(iso)
  return Number.isNaN(t) ? 0 : t
}

/**
 * Counts to show for "me": unsaved local edits win; then the last save response until the
 * realtime row catches up (so the echo of an older write can't make the steppers jump back);
 * then the realtime row (which also carries host edits).
 */
export function pickCounts(
  server: CountsRow | undefined,
  local: VegRecord | null,
  saved: CountsRow | null,
): VegRecord {
  if (local) return local
  if (saved && (!server || time(saved.updated_at) > time(server.updated_at))) return saved.counts
  return server?.counts ?? zeroRecord()
}

export interface CountsSaver<T> {
  /** Queue a value; saved after `delayMs` without further pushes. */
  push(value: T): void
  /** Save the queued value now (unmount / pagehide). */
  flush(): void
  /** True while a value is queued or a save is in flight. */
  busy(): boolean
}

interface Callbacks<R> {
  /** `idle`: nothing queued or in flight after this save. */
  onSaved(result: R, idle: boolean): void
  onError(error: unknown, idle: boolean): void
}

/** Debounced, strictly sequential saver: at most one save in flight; the latest value wins. */
export function createCountsSaver<T, R>(
  save: (value: T) => Promise<R>,
  cb: Callbacks<R>,
  delayMs = 400,
): CountsSaver<T> {
  let queued: { value: T } | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let inFlight = false

  const idle = () => !queued && !inFlight

  function run() {
    clearTimeout(timer)
    timer = undefined
    if (inFlight || !queued) return
    const { value } = queued
    queued = null
    inFlight = true
    save(value).then(
      (r) => done(() => cb.onSaved(r, idle())),
      (e: unknown) => done(() => cb.onError(e, idle())),
    )
  }

  function done(report: () => void) {
    inFlight = false
    report()
    // Edits made during the save: send them now if their debounce already ran out.
    if (queued && timer === undefined) run()
  }

  return {
    push(value) {
      queued = { value }
      clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        run()
      }, delayMs)
    },
    flush: run,
    busy: () => !idle(),
  }
}
