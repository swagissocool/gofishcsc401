-- Run this migration in the Supabase SQL Editor, or apply it as a migration.
-- Each signed-in player can read and add only their own game results.
create table if not exists public.game_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  player_books smallint not null check (player_books between 0 and 13),
  computer_books smallint not null check (computer_books between 0 and 13),
  outcome text not null check (outcome in ('win', 'loss', 'tie')),
  played_at timestamptz not null default now()
);

create index if not exists game_results_user_time_idx
  on public.game_results (user_id, played_at desc);

alter table public.game_results enable row level security;

create policy "Players can view their own games"
  on public.game_results for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Players can save their own games"
  on public.game_results for insert to authenticated
  with check ((select auth.uid()) = user_id);

grant select, insert on public.game_results to authenticated;
grant usage, select on sequence public.game_results_id_seq to authenticated;
