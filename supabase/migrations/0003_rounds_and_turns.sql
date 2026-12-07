-- Vegetable Stock: rounds and first-player order chosen at start. Run after 0002.
-- Paste whole into the Supabase SQL editor; safe to run more than once.

-- Number of rounds of the current game (normally one per player).
alter table rooms add column if not exists total_rounds int not null default 6;
-- Player ids in first-player order: round r is led by turn_order[(r - 1) % length].
alter table rooms add column if not exists turn_order jsonb not null default '[]'::jsonb;

alter table rooms drop constraint if exists rooms_total_rounds_range;
alter table rooms add constraint rooms_total_rounds_range check (total_rounds between 2 and 10);
alter table rooms drop constraint if exists rooms_round_range;
alter table rooms add constraint rooms_round_range check (round between 0 and total_rounds);

-- New game: also forget the turn order (the host chooses it again at start).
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
    turn_order = '[]'::jsonb,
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

revoke execute on function room_new_game(uuid, int, jsonb) from public, anon, authenticated;
grant execute on function room_new_game(uuid, int, jsonb) to service_role;
