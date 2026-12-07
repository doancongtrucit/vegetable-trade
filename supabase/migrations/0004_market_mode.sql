-- Vegetable Stock: "Biến động thị trường" mode (price track 0-1-2-3-5, no 4). Run after 0003.
-- Paste whole into the Supabase SQL editor; safe to run more than once.

-- Chosen at start; written with the plain room update (no RPC change needed).
alter table rooms add column if not exists market_mode boolean not null default false;
