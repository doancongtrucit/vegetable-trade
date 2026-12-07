-- Vegetable Stock: initial schema. Paste whole into the Supabase SQL editor.

create extension if not exists pgcrypto;

create or replace function set_updated_at() returns trigger
language plpgsql
set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  status text not null default 'setup' check (status in ('setup', 'playing', 'finished')),
  round int not null default 0,
  prices jsonb not null,
  crash_to int not null default 0 check (crash_to in (0, 1)),
  -- crashes of the round that produced this state (null after any other write)
  last_crashes jsonb,
  version int not null default 0,
  updated_at timestamptz not null default now()
);
alter table rooms add column if not exists last_crashes jsonb;
alter table rooms drop constraint if exists rooms_round_range;
alter table rooms add constraint rooms_round_range check (round between 0 and 6);

create table if not exists room_secrets (
  room_id uuid primary key references rooms (id) on delete cascade,
  host_token_hash text not null,
  pin_hash text not null
);

create table if not exists room_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms (id) on delete cascade,
  seq bigserial,
  kind text not null check (kind in ('round', 'manual')),
  before jsonb not null,
  after jsonb not null,
  increments jsonb,
  crashes jsonb,
  undone boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists room_events_room_seq_idx on room_events (room_id, seq desc);

create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms (id) on delete cascade,
  name text not null,
  counts jsonb not null default '{"tomato":0,"carrot":0,"cabbage":0,"corn":0,"eggplant":0}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists players_room_idx on players (room_id);

create table if not exists player_secrets (
  player_id uuid primary key references players (id) on delete cascade,
  token_hash text not null
);

drop trigger if exists rooms_set_updated_at on rooms;
create trigger rooms_set_updated_at before update on rooms
  for each row execute function set_updated_at();

drop trigger if exists players_set_updated_at on players;
create trigger players_set_updated_at before update on players
  for each row execute function set_updated_at();

-- Row level security. The server uses the service role (bypasses RLS).
alter table rooms enable row level security;
alter table room_secrets enable row level security;
alter table room_events enable row level security;
alter table players enable row level security;
alter table player_secrets enable row level security;

drop policy if exists "rooms are public" on rooms;
create policy "rooms are public" on rooms for select using (true);

drop policy if exists "players are public" on players;
create policy "players are public" on players for select using (true);

-- Explicit table grants (do not rely on project defaults). RLS still limits anon to SELECT.
grant select on rooms, players to anon, authenticated;
grant all on rooms, room_secrets, room_events, players, player_secrets to service_role;
grant usage, select on sequence room_events_seq_seq to service_role;

-- Realtime: with RLS on, DELETE events carry only the primary key in `old`, so the client
-- removes deleted players by id (no replica identity full needed).

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table rooms;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'players'
  ) then
    alter publication supabase_realtime add table players;
  end if;
end
$$;

-- Atomic: version-checked room write + event insert. Returns zero rows on version mismatch.
create or replace function room_update_with_event(
  p_room_id uuid,
  p_expected_version int,
  p_patch jsonb,
  p_event jsonb
) returns setof room_events
language plpgsql
set search_path = public as $$
declare
  n int;
begin
  update rooms set
    status = coalesce(p_patch ->> 'status', status),
    round = coalesce((p_patch ->> 'round')::int, round),
    prices = coalesce(p_patch -> 'prices', prices),
    crash_to = coalesce((p_patch ->> 'crash_to')::int, crash_to),
    last_crashes = case
      when not (p_patch ? 'last_crashes') then last_crashes
      when jsonb_typeof(p_patch -> 'last_crashes') = 'object' then p_patch -> 'last_crashes'
    end,
    version = version + 1
  where id = p_room_id and version = p_expected_version;
  get diagnostics n = row_count;
  if n = 0 then
    return;
  end if;

  return query
  insert into room_events (room_id, kind, before, after, increments, crashes)
  values (
    p_room_id,
    p_event ->> 'kind',
    p_event -> 'before',
    p_event -> 'after',
    case when jsonb_typeof(p_event -> 'increments') = 'object' then p_event -> 'increments' end,
    case when jsonb_typeof(p_event -> 'crashes') = 'object' then p_event -> 'crashes' end
  )
  returning *;
end;
$$;

-- Atomic: version-checked room write + mark event undone. False on mismatch.
create or replace function room_update_and_mark_undone(
  p_room_id uuid,
  p_expected_version int,
  p_patch jsonb,
  p_event_id uuid
) returns boolean
language plpgsql
set search_path = public as $$
declare
  n int;
begin
  if not exists (select 1 from room_events where id = p_event_id and room_id = p_room_id) then
    return false;
  end if;

  update rooms set
    status = coalesce(p_patch ->> 'status', status),
    round = coalesce((p_patch ->> 'round')::int, round),
    prices = coalesce(p_patch -> 'prices', prices),
    crash_to = coalesce((p_patch ->> 'crash_to')::int, crash_to),
    last_crashes = case
      when not (p_patch ? 'last_crashes') then last_crashes
      when jsonb_typeof(p_patch -> 'last_crashes') = 'object' then p_patch -> 'last_crashes'
    end,
    version = version + 1
  where id = p_room_id and version = p_expected_version;
  get diagnostics n = row_count;
  if n = 0 then
    return false;
  end if;

  update room_events set undone = true where id = p_event_id and room_id = p_room_id;
  return true;
end;
$$;

-- Atomic new game: version-checked reset of the room, its events and all player counts.
create or replace function room_new_game(
  p_room_id uuid,
  p_expected_version int,
  p_prices jsonb
) returns boolean
language plpgsql
set search_path = public as $$
declare
  n int;
begin
  update rooms set
    status = 'setup',
    round = 0,
    prices = p_prices,
    last_crashes = null,
    version = version + 1
  where id = p_room_id and version = p_expected_version;
  get diagnostics n = row_count;
  if n = 0 then
    return false;
  end if;

  delete from room_events where room_id = p_room_id;
  update players
    set counts = '{"tomato":0,"carrot":0,"cabbage":0,"corn":0,"eggplant":0}'::jsonb
    where room_id = p_room_id;
  return true;
end;
$$;

-- Only the server (service role) may call the atomic write functions.
revoke execute on function room_update_with_event(uuid, int, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function room_update_and_mark_undone(uuid, int, jsonb, uuid) from public, anon, authenticated;
revoke execute on function room_new_game(uuid, int, jsonb) from public, anon, authenticated;
grant execute on function room_update_with_event(uuid, int, jsonb, jsonb) to service_role;
grant execute on function room_update_and_mark_undone(uuid, int, jsonb, uuid) to service_role;
grant execute on function room_new_game(uuid, int, jsonb) to service_role;
