# Vegetable Stock Realtime Price Board — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A shared real-time web app replacing the paper price cards of "Thương Vụ Rau Củ": a host-controlled price board on a tablet, live prices and a public leaderboard on every phone, manual card-count entry for scoring.

**Architecture:** Next.js App Router app. A pure TypeScript price/score engine. A room service (all game mutations) written against a `RoomStore` interface, tested with an in-memory store and run in production against Supabase Postgres through Next.js route handlers using the service-role key. Clients read with the anon key and subscribe to Supabase Realtime `postgres_changes` on `rooms` and `players`; they never write to the DB directly.

**Tech Stack:** Next.js (latest, App Router, TypeScript), Tailwind CSS v4, Framer Motion (`motion` package), `@supabase/supabase-js` v2, Vitest, `qrcode.react`. Deploy: Vercel + Supabase free tier.

**Spec:** `docs/superpowers/specs/2026-12-07-vegetable-stock-design.md`

## Global Constraints

- Prices are integers in **[0, 5]**; exceeding 5 crashes to `crashTo`, default **0**, settable to 0 or 1.
- Initial prices: the 5 vegetables get a random permutation of **{0,1,2,3,4}**.
- **6 rounds**. Confirming round 6 sets status `finished`.
- `+1`s apply **sequentially** (4 with +3 → 5 → 0 → 1); a vegetable can crash several times in one round.
- Undo is one stack covering both `round` and `manual` events; undoing round 6 returns status to `playing`.
- Score = Σ count × current price; computed client-side, never stored.
- Counts and live scores of all players are **public** during the game.
- UI copy in Vietnamese; code, file names and commits in English (Conventional Commits).
- All vegetable artwork is original (SVG/emoji); no official publisher art.
- Never commit `.env*` files or personal data; commit with the GitHub noreply identity.
- Token hashes live only in `room_secrets` / `player_secrets`, which have no public select.
- Player soft cap 6: show a warning past 6, never block.

## Review Focus

1. Host double-taps "Xác nhận vòng" or two host devices act at once → exactly one round applied (optimistic `version` check). Test in Task 4.
2. Counts that are negative, non-integer, > 45, or missing a vegetable → rejected with 400, stored counts unchanged. Test in Task 4.
3. Player name that is blank, whitespace-only, or > 20 chars → trimmed; blank rejected, long rejected. Test in Task 4.
4. Undo with an empty stack (game just started) → returns error `NOTHING_TO_UNDO`, state unchanged; undo after finish → `playing`, round 5. Test in Task 4.
5. Wrong host PIN or unknown room code → `FORBIDDEN` / `NOT_FOUND`, no token issued. Test in Task 4.

---

## File Structure

```
vegetable-stock/
  src/
    game/vegetables.ts        # VEG_IDS, VEGETABLES config (name, color, emoji)
    game/engine.ts            # pure price rules
    game/score.ts             # score + ranking
    server/errors.ts          # GameError + codes → HTTP status
    server/tokens.ts          # token/PIN generation + sha256 hashing
    server/store.ts           # RoomStore interface + row types
    server/memory-store.ts    # in-memory RoomStore (tests)
    server/supabase-store.ts  # Supabase RoomStore (prod)
    server/room-service.ts    # every game mutation
    app/api/...               # route handlers (thin)
    lib/supabase-browser.ts   # anon client
    lib/local-tokens.ts       # localStorage token helpers
    lib/use-room.ts           # fetch + realtime hook
    components/...            # UI
    app/page.tsx              # home: create / join
    app/r/[code]/page.tsx     # phone view (player/spectator)
    app/r/[code]/board/page.tsx # tablet board (+ host controls)
  supabase/migrations/0001_init.sql
  tests/...                   # vitest
```

---

### Task 1: Scaffold project and vegetable config

**Files:**
- Create: project via `create-next-app`, `vitest.config.ts`, `src/game/vegetables.ts`, `.gitignore` (ensure `.env*` ignored)
- Test: `tests/game/vegetables.test.ts`

**Interfaces:**
- Produces:
  - `type VegId = 'tomato' | 'carrot' | 'cabbage' | 'corn' | 'eggplant'`
  - `const VEG_IDS: readonly VegId[]` (that order)
  - `type VegRecord = Record<VegId, number>`
  - `const VEGETABLES: Record<VegId, { name: string; color: string; emoji: string }>` — names `Cà chua, Cà rốt, Bắp cải, Bắp, Cà tím` (placeholders; one file to change)
  - `function zeroRecord(): VegRecord`

- [ ] **Step 1:** In `D:\Claude Cowork\Code\vegetable-stock` (the `docs/` folder already exists) run `npx create-next-app@latest . --ts --tailwind --app --src-dir --eslint --use-npm --import-alias "@/*"`, then `npm i motion @supabase/supabase-js qrcode.react` and `npm i -D vitest`. Add script `"test": "vitest run"`. `git init`, set local `user.email` to the user's GitHub noreply address (ask if unknown).
- [ ] **Step 2: Write the failing test** `vegetables.test.ts`: `VEG_IDS` has length 5 and no duplicates; every id has a `VEGETABLES` entry with non-empty `name`; `zeroRecord()` equals `{tomato:0,carrot:0,cabbage:0,corn:0,eggplant:0}`.
- [ ] **Step 3:** Run `npm test` → FAIL (module missing).
- [ ] **Step 4:** Implement `src/game/vegetables.ts`.
- [ ] **Step 5:** Run `npm test` → PASS; `npm run build` → succeeds.
- [ ] **Step 6: Commit** `chore: scaffold next.js app with vegetable config`

### Task 2: Price engine

**Files:**
- Create: `src/game/engine.ts`
- Test: `tests/game/engine.test.ts`

**Interfaces:**
- Consumes: `VegId`, `VEG_IDS`, `VegRecord`, `zeroRecord` (Task 1)
- Produces:
  - `const MIN_PRICE = 0, MAX_PRICE = 5, TOTAL_ROUNDS = 6`
  - `type CrashTo = 0 | 1`
  - `function randomInitialPrices(rng?: () => number): VegRecord`
  - `function applyIncrements(prices: VegRecord, increments: VegRecord, crashTo: CrashTo): { prices: VegRecord; crashes: VegRecord }`
  - `function isValidPrices(p: unknown): p is VegRecord` (all 5 keys, integers 0..5)
  - `function isValidIncrements(i: unknown): i is VegRecord` (all 5 keys, integers 0..10)

- [ ] **Step 1: Write the failing tests**
  - `randomInitialPrices` with 50 seeded rngs: values sorted always equal `[0,1,2,3,4]`.
  - `applyIncrements({tomato:4,…0}, {tomato:3,…0}, 0)` → tomato `1`, crashes.tomato `1`.
  - price 5 +1 crashTo 1 → `1`, crashes `1`.
  - price 0 +10 crashTo 0 → `4`, crashes `1`. Price 5 +7 crashTo 0 → `0`, crashes `2`.
  - zero increments → same prices, all crashes 0; input objects not mutated.
  - `isValidPrices`: false for a value of 6, -1, 2.5, or a missing key; true for `{tomato:0,carrot:5,…}`.
  - `isValidIncrements`: false for 11, -1, 1.5, missing key; true for all zeros.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement. Apply each +1 as a loop step: `p === MAX_PRICE ? (crashes++, crashTo) : p + 1`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat: add price engine with sequential crash rule`

### Task 3: Score and ranking

**Files:**
- Create: `src/game/score.ts`
- Test: `tests/game/score.test.ts`

**Interfaces:**
- Consumes: `VegRecord`, `VEG_IDS`
- Produces:
  - `function score(counts: VegRecord, prices: VegRecord): number`
  - `type RankedPlayer<T> = T & { score: number; rank: number }`
  - `function rankPlayers<T extends { name: string; counts: VegRecord }>(players: T[], prices: VegRecord): RankedPlayer<T>[]` — sort by score desc, then name (`localeCompare` 'vi'); equal scores share rank (1,1,3).

- [ ] **Step 1: Write the failing tests:** `score({tomato:3,carrot:2,…0},{tomato:4,carrot:5,…})` = 22; ties → ranks `[1,1,3]`; empty list → `[]`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat: add scoring and ranking`

### Task 4: Room service over an in-memory store

**Files:**
- Create: `src/server/errors.ts`, `src/server/tokens.ts`, `src/server/store.ts`, `src/server/memory-store.ts`, `src/server/room-service.ts`
- Test: `tests/server/room-service.test.ts`

**Interfaces:**
- Consumes: engine (Task 2), `VegRecord` (Task 1)
- Produces:
  - `errors.ts`: `type ErrorCode = 'NOT_FOUND'|'FORBIDDEN'|'BAD_REQUEST'|'CONFLICT'|'NOTHING_TO_UNDO'|'WRONG_STATUS'`; `class GameError extends Error { code: ErrorCode }`; `function httpStatus(code: ErrorCode): number` (404,403,400,409,409,409)
  - `tokens.ts`: `newToken(): string` (32 random bytes, base64url), `newPin(): string` (4 digits), `newRoomCode(): string` (`RAU-` + 4 digits), `hash(s: string): string` (sha256 hex)
  - `store.ts`:
    ```ts
    type RoomStatus = 'setup' | 'playing' | 'finished'
    interface RoomRow { id: string; code: string; status: RoomStatus; round: number; prices: VegRecord; crash_to: CrashTo; last_crashes: VegRecord | null; version: number; updated_at: string }
    // last_crashes: crashes of the round that produced this state; every non-round write sets null
    interface RoomSecrets { room_id: string; host_token_hash: string; pin_hash: string }
    interface EventRow { id: string; room_id: string; seq: number; kind: 'round'|'manual'; before: VegRecord; after: VegRecord; increments: VegRecord|null; crashes: VegRecord|null; undone: boolean; created_at: string }
    interface PlayerRow { id: string; room_id: string; name: string; counts: VegRecord; updated_at: string }
    interface RoomStore {
      createRoom(room: Omit<RoomRow,'id'|'version'|'updated_at'>, secrets: Omit<RoomSecrets,'room_id'>): Promise<RoomRow>
      getRoomByCode(code: string): Promise<RoomRow | null>
      getSecrets(roomId: string): Promise<RoomSecrets>
      setHostTokenHash(roomId: string, hash: string): Promise<void>
      // Writes room only if current version === expectedVersion; bumps version. Returns false on mismatch.
      updateRoom(roomId: string, expectedVersion: number, patch: RoomPatch): Promise<boolean>
      // RoomPatch = Partial<Pick<RoomRow,'status'|'round'|'prices'|'crash_to'|'last_crashes'>>
      // Atomic (one RPC): version-checked room write + event insert. null on mismatch, nothing written.
      updateRoomWithEvent(roomId: string, expectedVersion: number, patch: RoomPatch, event: Omit<EventRow,'id'|'seq'|'created_at'|'undone'|'room_id'>): Promise<EventRow | null>
      // Atomic (one RPC): version-checked room write + mark event undone. false on mismatch.
      updateRoomAndMarkUndone(roomId: string, expectedVersion: number, patch: RoomPatch, eventId: string): Promise<boolean>
      lastActiveEvent(roomId: string): Promise<EventRow | null>
      // Atomic (one RPC): version-checked reset to setup/round 0/prices, delete events, zero all counts.
      newGame(roomId: string, expectedVersion: number, prices: VegRecord): Promise<boolean>
      listPlayers(roomId: string): Promise<PlayerRow[]>
      insertPlayer(roomId: string, name: string, tokenHash: string | null): Promise<PlayerRow>
      getPlayerTokenHash(playerId: string): Promise<string | null>
      updatePlayer(playerId: string, patch: Partial<Pick<PlayerRow,'name'|'counts'>>): Promise<PlayerRow>
      deletePlayer(playerId: string): Promise<void>
    }
    ```
  - `room-service.ts` (all take `store: RoomStore` first; all throw `GameError`):
    - `createRoom(store) → { room: RoomRow; hostToken: string; pin: string }` (status `setup`, round 0, `randomInitialPrices()`, crash_to 0)
    - `claimHost(store, code, pin) → { hostToken }` (issues a new token, replaces hash)
    - `hostAction(store, code, hostToken, action: HostAction) → RoomRow` where
      ```ts
      type HostAction =
        | { type: 'reroll' } | { type: 'setPrices'; prices: VegRecord }   // setup only
        | { type: 'start' }                                                // setup → playing
        | { type: 'confirmRound'; increments: VegRecord; expectedVersion: number } // playing only
        | { type: 'manual'; prices: VegRecord }                            // playing|finished, records 'manual' event
        | { type: 'undo' } | { type: 'setCrashTo'; value: CrashTo }
        | { type: 'newGame' }   // → store.newGame: setup, round 0, new random prices, events cleared, counts zeroed, keep players
        | { type: 'addPlayer'; name: string } | { type: 'updatePlayer'; playerId: string; name?: string; counts?: VegRecord }
        | { type: 'deletePlayer'; playerId: string }
      ```
      Every room write passes the version read at the start; `confirmRound` uses the client's `expectedVersion` so a stale double-tap gets `CONFLICT`. On round 6 confirm set status `finished`. Undo restores `before`; for `round` events round − 1 and status `playing`.
    - `joinAsPlayer(store, code, name) → { player: PlayerRow; playerToken: string }`
    - `updateOwnPlayer(store, code, playerId, playerToken, patch: { name?: string; counts?: VegRecord }) → PlayerRow`
    - Name rule: `trim()`, length 1..20 else `BAD_REQUEST`. Counts rule: all 5 keys, integers 0..45 else `BAD_REQUEST`. Counts editable in any status.

- [ ] **Step 1: Write the failing tests** (use `MemoryStore`):
  - create → status `setup`, round 0, pin is 4 digits, `getSecrets` holds hashes not raw values.
  - claimHost wrong pin → `FORBIDDEN`; unknown code → `NOT_FOUND`; right pin → new token works, old token → `FORBIDDEN`.
  - confirmRound before `start` → `WRONG_STATUS`.
  - start, then `confirmRound` with tomato +3 from 4 → prices.tomato 1, round 1; event crashes.tomato 1.
  - same `expectedVersion` sent twice → second `CONFLICT`, round still 1.
  - six rounds → status `finished`; confirmRound again → `WRONG_STATUS`; undo → `playing`, round 5.
  - undo right after start → `NOTHING_TO_UNDO`; manual then undo → previous prices, round unchanged.
  - newGame → setup, round 0, players kept with zero counts, undo → `NOTHING_TO_UNDO`.
  - joinAsPlayer `"  An  "` → name `An`; `"   "` → `BAD_REQUEST`; 21 chars → `BAD_REQUEST`.
  - updateOwnPlayer counts `{tomato:-1,…}`, `{tomato:2.5,…}`, `{tomato:46,…}`, missing key → `BAD_REQUEST`, stored counts unchanged; wrong player token → `FORBIDDEN`.
  - host `addPlayer`/`updatePlayer`/`deletePlayer` work without a player token; 7th player allowed.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement errors, tokens (Node `crypto`), store types, `MemoryStore`, service.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat: add room service with host, undo and player rules`

### Task 5: Supabase schema, store and API routes

**Files:**
- Create: `supabase/migrations/0001_init.sql`, `src/server/supabase-store.ts`, `src/server/supabase-admin.ts`, `.env.example`
- Create routes: `src/app/api/rooms/route.ts` (POST create), `src/app/api/rooms/[code]/host/claim/route.ts` (POST `{pin}`), `src/app/api/rooms/[code]/host/route.ts` (POST `{hostToken, action}`), `src/app/api/rooms/[code]/players/route.ts` (POST `{name}`), `src/app/api/rooms/[code]/players/[id]/route.ts` (PATCH `{playerToken, name?, counts?}`)
- Create: `src/server/handle.ts` — `withErrors(fn)` maps `GameError` → `{ error: code }` + `httpStatus`, unknown → 500.

**Interfaces:**
- Consumes: `RoomStore`, room-service functions (Task 4)
- Produces: `SupabaseStore implements RoomStore`; HTTP API above, each success returns JSON `{ room?, player?, hostToken?, pin?, playerToken?, code? }`. Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

- [ ] **Step 1:** Write migration: tables `rooms` (+ `version int not null default 0`, `updated_at` trigger), `room_secrets`, `room_events` (`seq bigserial`), `players`, `player_secrets(player_id, token_hash)`; FKs `on delete cascade`; unique `rooms.code`. RLS enabled on all; `select` policy `using (true)` on `rooms` and `players` only; no policies on secrets/events. `alter publication supabase_realtime add table rooms, players;`. Realtime DELETE events under RLS carry only the primary key in `old`, so clients remove deleted players by `old.id` (no replica identity full). Explicit grants: `select` on `rooms, players` to `anon, authenticated`; all tables (+ `room_events` sequence) to `service_role`. `rooms.last_crashes jsonb` (written by the round RPC, null otherwise), `check (round between 0 and 6)`. RPCs `room_update_with_event`, `room_update_and_mark_undone`, `room_new_game` (`set search_path = public`, execute revoked from `public, anon, authenticated`, granted to `service_role`).
- [ ] **Step 2:** Implement `SupabaseStore`. `updateRoom` = `update … set version = version + 1 where id = ? and version = ?` and return `count === 1`. `lastActiveEvent` = order by `seq desc` where `undone = false` limit 1.
- [ ] **Step 3:** Implement route handlers (all `export const runtime = 'nodejs'`), validating bodies before calling the service.
- [ ] **Step 4:** Ask the user to create a Supabase project and run the migration (SQL editor or `supabase db push`); put keys in `.env.local` (never committed). Write `.env.example` with the three names, empty.
- [ ] **Step 5: Verify:** `npm run build` passes; with `npm run dev`, run `scripts/smoke.http`-style curl sequence: create room → start → confirmRound → join player → PATCH counts; each returns 200 and the Supabase table editor shows the rows. Bad PIN returns 403.
- [ ] **Step 6: Commit** `feat: add supabase schema, store and api routes`

### Task 6: Client data layer

**Files:**
- Create: `src/lib/supabase-browser.ts`, `src/lib/local-tokens.ts`, `src/lib/use-room.ts`, `src/lib/api.ts`
- Test: `tests/lib/local-tokens.test.ts` (vitest `environment: 'jsdom'` for this file; `npm i -D jsdom`)

**Interfaces:**
- Produces:
  - `local-tokens.ts`: `getHostToken(code)`, `setHostToken(code, t)`, `getPlayer(code): {playerId, playerToken} | null`, `setPlayer(code, v)`, `clearPlayer(code)` — keys `vs:host:<code>`, `vs:player:<code>`.
  - `api.ts`: `createRoom()`, `claimHost(code,pin)`, `hostAction(code, action)` (reads host token itself), `joinRoom(code,name)`, `updateMe(code, patch)`; throw `Error(code)` on non-2xx.
  - `use-room.ts`: `useRoom(code): { room: RoomRow|null; prevRoom: RoomRow|null; players: PlayerRow[]; status: 'loading'|'live'|'reconnecting'|'not_found' }` — initial select of room + players; subscribe `postgres_changes` on `rooms` (filter `id=eq.<id>`) and `players` (filter `room_id=eq.<id>`); on `CHANNEL_ERROR`/`TIMED_OUT`/`visibilitychange` to visible → refetch everything. `prevRoom` is the room state before the latest change, used by views to animate.

- [ ] **Step 1: Write failing tests** for `local-tokens` round-trip and per-code isolation.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** implement all four files. **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat: add client api, token storage and realtime room hook`

### Task 7: Board view (tablet)

**Files:**
- Create: `src/components/board/PriceTrack.tsx`, `src/components/board/VegToken.tsx`, `src/components/board/RoundBadge.tsx`, `src/components/board/JoinQr.tsx`, `src/components/Leaderboard.tsx`, `src/components/VegIcon.tsx`, `src/app/r/[code]/board/page.tsx`, theme in `src/app/globals.css`
- Create: `src/lib/price-diff.ts` + `tests/lib/price-diff.test.ts`

**Interfaces:**
- Consumes: `useRoom`, `rankPlayers`, `VEGETABLES`, `MAX_PRICE`
- Produces: `diffPrices(prev: VegRecord, next: VegRecord): Record<VegId, 'up'|'down'|'same'>`; `<Leaderboard players prices finished expandable />` (tap a row to show that player's 5 counts) reused by Task 9.

- [ ] **Step 1: Failing test** `diffPrices({tomato:5,…},{tomato:0,…}).tomato === 'down'`, up/same cases. Run → FAIL. Implement. Run → PASS.
- [ ] **Step 2:** Build the board: wooden table background (CSS gradients/texture, no external art), 6 columns 0–5 drawn as cream paper cards, one `VegToken` per vegetable positioned by `layout` animation (Framer `motion` `layoutId`), price numerals ≥ 64px. A vegetable is a **crash** when `diffPrices(prevRoom.prices, room.prices)` is `down` **and** `room.round > prevRoom.round` (so undo / manual edits just slide, no crash effect): shake + drop + "SẬP GIÁ!" banner for that vegetable (~1.2 s). `RoundBadge` "Vòng N/6" (setup: "Chuẩn bị", finished: "Kết thúc"). `JoinQr` shows code + QR of `/r/<code>`, collapsible. `Leaderboard` at the side. Status dot for `reconnecting`. `not_found` → "Không tìm thấy bàn".
- [ ] **Step 3: Verify** in browser preview at 1180×820: two tabs on the same room; a `confirmRound` via curl animates the token in both; crash shows banner. Screenshot.
- [ ] **Step 4: Commit** `feat: add realtime board view`

### Task 8: Host controls on the board

**Files:**
- Create: `src/components/host/HostPanel.tsx`, `IncrementPad.tsx`, `SetupPanel.tsx`, `ManualPricesDialog.tsx`, `SettingsDialog.tsx`, `PlayersDialog.tsx`, `ClaimHostDialog.tsx`; modify `src/app/r/[code]/board/page.tsx`

**Interfaces:**
- Consumes: `hostAction`, `claimHost`, `getHostToken`, `applyIncrements` (for preview), `useRoom`

- [ ] **Step 1:** `HostPanel` renders only when `getHostToken(code)` exists; otherwise a small "Nhận quyền Host" button opens `ClaimHostDialog` (PIN input).
- [ ] **Step 2:** `SetupPanel` (status `setup`): "Xáo lại" (`reroll`), tap a vegetable to cycle its price (`setPrices`, values must stay valid), "Bắt đầu" (`start`).
- [ ] **Step 3:** `IncrementPad` (status `playing`): 5 large vegetable buttons, each tap +1 with a count badge and a − button; preview row computed with `applyIncrements` showing new prices and "sẽ sập!" warnings; "Xác nhận vòng" sends `confirmRound` with `expectedVersion = room.version`, disabled while pending, then resets the pad. On `CONFLICT` show "Giá vừa được cập nhật, kiểm tra lại" and reset.
- [ ] **Step 4:** Toolbar: "Hoàn tác" (`undo`; on `NOTHING_TO_UNDO` toast "Không còn gì để hoàn tác"), "Chỉnh giá" (`ManualPricesDialog`, steppers 0–5), "Người chơi" (`PlayersDialog`: add, rename, edit counts, delete with confirm; warning text when > 6), "Cài đặt" (`SettingsDialog`: crashTo 0/1, shows PIN — PIN is shown once at creation and stored in localStorage `vs:pin:<code>` on that device), "Ván mới" (confirm dialog, `newGame`). "Tôi cũng chơi" opens the player join flow on the tablet (reuses Task 9 `JoinForm`).
- [ ] **Step 5: Verify** in preview: full 6-round game from setup to finished with undo and a manual edit; double-tapping confirm applies once; claim host in a second tab with the PIN, first tab's controls then fail with a "mất quyền Host" message.
- [ ] **Step 6: Commit** `feat: add host controls`

### Task 9: Phone view and home page

**Files:**
- Create: `src/components/player/JoinForm.tsx`, `CountsEditor.tsx`, `MiniPriceList.tsx`, `ScoreCard.tsx`, `Podium.tsx`; `src/app/r/[code]/page.tsx`; modify `src/app/page.tsx`; `README.md`

**Interfaces:**
- Consumes: `useRoom`, `joinRoom`, `updateMe`, `getPlayer`, `score`, `rankPlayers`, `Leaderboard`, `diffPrices`
- Produces: `<CountsEditor counts onChange disabled? />` — the seam for future OCR (spec §6.4); `<JoinForm code onJoined />`.

- [ ] **Step 1:** Phone page (portrait): `MiniPriceList` (5 rows: icon, name, price, ▲/▼ flash from `diffPrices`), round badge. If no stored player → `JoinForm` (name 1–20). Else `CountsEditor` (5 big −/+ steppers, debounced 400 ms `updateMe`), `ScoreCard` (big live score + rank "Hạng 2/5"), `Leaderboard expandable`. If the stored player id is no longer in `players` (host deleted it) → `clearPlayer` and show `JoinForm`. Link "Mở bảng lớn" → `/r/<code>/board`.
- [ ] **Step 2:** Finished status → `Podium` top 3 above the leaderboard, label "Kết quả cuối".
- [ ] **Step 3:** Home `/`: "Tạo bàn mới" → `createRoom`, store host token + PIN, go to `/r/<code>/board`, show PIN once in a dialog. "Vào bàn" input for code → `/r/<code>`.
- [ ] **Step 4:** README (Vietnamese): create Supabase project, run migration, `.env.local`, `npm run dev`, deploy to Vercel with the three env vars.
- [ ] **Step 5: Verify** in preview: phone viewport (375×812) + board tab on one room; join two players, edit counts, scores and ranks update on both; host confirms a round → phone price flashes and score changes; reload phone → same player restored.
- [ ] **Step 6:** `npm test` and `npm run build` → all pass. **Commit** `feat: add phone view, home page and readme`
