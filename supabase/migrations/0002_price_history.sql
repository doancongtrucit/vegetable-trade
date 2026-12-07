-- Vegetable Stock: price history for the stock-style board. Run after 0001_init.sql.
-- Paste whole into the Supabase SQL editor; safe to run more than once.

-- Prices at the start of the game and after each round; [] during setup.
alter table rooms add column if not exists history jsonb not null default '[]'::jsonb;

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
    history = case
      when jsonb_typeof(p_patch -> 'history') = 'array' then p_patch -> 'history'
      else history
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
    history = case
      when jsonb_typeof(p_patch -> 'history') = 'array' then p_patch -> 'history'
      else history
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
    history = '[]'::jsonb,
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

revoke execute on function room_update_with_event(uuid, int, jsonb, jsonb) from public, anon, authenticated;
revoke execute on function room_update_and_mark_undone(uuid, int, jsonb, uuid) from public, anon, authenticated;
revoke execute on function room_new_game(uuid, int, jsonb) from public, anon, authenticated;
grant execute on function room_update_with_event(uuid, int, jsonb, jsonb) to service_role;
grant execute on function room_update_and_mark_undone(uuid, int, jsonb, uuid) to service_role;
grant execute on function room_new_game(uuid, int, jsonb) to service_role;
