-- Milestone 2 (8.6): a counter for the translator's hourly limit.
-- It stores no text, only who asked and when, because the limit is the only thing
-- it is used for. Rows older than a day are deleted by the job at the bottom.

create table public.translator_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  direction text not null check (direction in ('en-de', 'de-en')),
  created_at timestamptz not null default now()
);

create index translator_requests_user_created_idx
  on public.translator_requests (user_id, created_at desc);

alter table public.translator_requests enable row level security;

create policy "translator_requests: read own"
  on public.translator_requests for select
  using ((select auth.uid()) = user_id);

create policy "translator_requests: insert own"
  on public.translator_requests for insert
  with check ((select auth.uid()) = user_id);

-- A failed translation removes its own row, so it does not use up the allowance.
create policy "translator_requests: delete own"
  on public.translator_requests for delete
  using ((select auth.uid()) = user_id);

-- Retention: delete rows older than a day, every night at 03:15 UTC.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'delete-old-translator-requests',
  '15 3 * * *',
  $$ delete from public.translator_requests where created_at < now() - interval '1 day' $$
);
