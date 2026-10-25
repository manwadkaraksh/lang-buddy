-- Milestone 5 (8.11): speaking practice.
-- speaking_attempts keeps the scores of every scored try and the words that need work. It never holds the recording: the audio
-- goes from the browser through the server to Azure and is not kept. reference_text is the course sentence that was read aloud.
create table public.speaking_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  reference_text text not null,
  lesson_id text,
  accuracy numeric not null,
  fluency numeric not null,
  completeness numeric not null,
  pron_score numeric not null,
  flagged_words jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index speaking_attempts_user_created_idx on public.speaking_attempts (user_id, created_at desc);

alter table public.speaking_attempts enable row level security;

create policy "speaking_attempts: read own"
  on public.speaking_attempts for select
  using ((select auth.uid()) = user_id);

create policy "speaking_attempts: insert own"
  on public.speaking_attempts for insert
  with check ((select auth.uid()) = user_id);

-- A counter for the limits on speaking practice: who asked, when, and how many seconds of audio were sent. It is used for the
-- hourly limit per learner and for the monthly ceiling for everyone together (kept under Azure's free allowance).
create table public.speech_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  seconds numeric not null check (seconds > 0),
  created_at timestamptz not null default now()
);

create index speech_requests_user_created_idx on public.speech_requests (user_id, created_at desc);
create index speech_requests_created_idx on public.speech_requests (created_at);

alter table public.speech_requests enable row level security;

create policy "speech_requests: read own"
  on public.speech_requests for select
  using ((select auth.uid()) = user_id);

create policy "speech_requests: insert own"
  on public.speech_requests for insert
  with check ((select auth.uid()) = user_id);

-- A try that fails before it is scored takes its row back, so it does not use up the allowance.
create policy "speech_requests: delete own"
  on public.speech_requests for delete
  using ((select auth.uid()) = user_id);

-- The monthly ceilings need totals across all learners, which row level security hides. These two functions return only one
-- number each (never rows), so they are safe to call as a signed-in learner.
create or replace function public.speech_seconds_since(since timestamptz)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(seconds), 0) from public.speech_requests where created_at >= since
$$;

create or replace function public.audio_characters_since(since timestamptz)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(characters), 0)::bigint from public.audio_clips where created_at >= since
$$;

revoke all on function public.speech_seconds_since(timestamptz) from public;
revoke all on function public.audio_characters_since(timestamptz) from public;
grant execute on function public.speech_seconds_since(timestamptz) to authenticated;
grant execute on function public.audio_characters_since(timestamptz) to authenticated;

-- Retention: the monthly total needs the whole current month, so rows are kept 40 days (nightly at 03:25 UTC).
select cron.schedule(
  'delete-old-speech-requests',
  '25 3 * * *',
  $$ delete from public.speech_requests where created_at < now() - interval '40 days' $$
);
