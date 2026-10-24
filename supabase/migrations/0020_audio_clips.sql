-- Milestone 5 (8.10): listening audio.
-- audio_clips lists the clips that exist (one per voice and text, named by a hash of both). It holds no text, only the
-- hash, the voice and how many characters Azure billed. The mp3 files are in a private Storage bucket called audio.
-- Both are written and read with the server's secret key only: with row level security on and no policies, learners
-- cannot reach either directly. They get short signed links from /api/tts.

create table public.audio_clips (
  hash text primary key,
  voice text not null,
  characters integer not null check (characters > 0),
  created_at timestamptz not null default now()
);

alter table public.audio_clips enable row level security;

insert into storage.buckets (id, name, public)
values ('audio', 'audio', false)
on conflict (id) do nothing;

-- A counter for the hourly limit on new clips, like translator_requests: who asked and when, never the text.
create table public.audio_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index audio_requests_user_created_idx on public.audio_requests (user_id, created_at desc);

alter table public.audio_requests enable row level security;

create policy "audio_requests: read own"
  on public.audio_requests for select
  using ((select auth.uid()) = user_id);

create policy "audio_requests: insert own"
  on public.audio_requests for insert
  with check ((select auth.uid()) = user_id);

-- A failed clip removes its own row, so it does not use up the allowance.
create policy "audio_requests: delete own"
  on public.audio_requests for delete
  using ((select auth.uid()) = user_id);

-- Retention: delete rows older than a day, every night at 03:20 UTC.
select cron.schedule(
  'delete-old-audio-requests',
  '20 3 * * *',
  $$ delete from public.audio_requests where created_at < now() - interval '1 day' $$
);
