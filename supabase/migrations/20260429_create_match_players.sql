create table if not exists public.match_players (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (match_id, player_id)
);

alter table public.match_players enable row level security;

drop policy if exists "match_players_select_anon" on public.match_players;
create policy "match_players_select_anon"
on public.match_players
for select
to anon
using (true);

drop policy if exists "match_players_insert_anon" on public.match_players;
create policy "match_players_insert_anon"
on public.match_players
for insert
to anon
with check (true);

drop policy if exists "match_players_delete_anon" on public.match_players;
create policy "match_players_delete_anon"
on public.match_players
for delete
to anon
using (true);
