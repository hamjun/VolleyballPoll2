create table if not exists public.poll_states (
  id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.poll_states enable row level security;

drop policy if exists "poll_states_no_public_access" on public.poll_states;

create policy "poll_states_no_public_access"
on public.poll_states
for all
using (false)
with check (false);
