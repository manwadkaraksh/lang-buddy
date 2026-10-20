-- Milestone 3 (8.8): every quiz answer, and a counter for the hourly quiz limit.

-- One row per answered question. Weak spots (8.12) are found by grouping mistakes by topic.
-- A deleted word or note leaves its answers behind (set null) so accuracy history survives.
create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id uuid references public.words (id) on delete set null,
  note_id uuid references public.notes (id) on delete set null,
  lesson_id text,                              -- lessons arrive in Milestone 4, so no foreign key yet
  question_type text not null check (question_type in ('meaning', 'article', 'blank', 'plural')),
  topic text not null check (topic in ('Articles', 'Cases', 'Verbs', 'Word order', 'Plurals', 'Pronunciation', 'Other')),
  correct boolean not null,
  answered_at timestamptz not null default now()
);

create index quiz_attempts_user_answered_idx
  on public.quiz_attempts (user_id, answered_at desc);
create index quiz_attempts_user_word_idx
  on public.quiz_attempts (user_id, word_id)
  where correct = false;

alter table public.quiz_attempts enable row level security;

create policy "quiz_attempts: read own"
  on public.quiz_attempts for select
  using ((select auth.uid()) = user_id);

create policy "quiz_attempts: insert own"
  on public.quiz_attempts for insert
  with check ((select auth.uid()) = user_id);

-- Counts quizzes started, for the hourly limit (10 per learner). It stores no words or answers.
-- Rows older than a day are deleted by the job at the bottom.
create table public.quiz_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index quiz_requests_user_created_idx
  on public.quiz_requests (user_id, created_at desc);

alter table public.quiz_requests enable row level security;

create policy "quiz_requests: read own"
  on public.quiz_requests for select
  using ((select auth.uid()) = user_id);

create policy "quiz_requests: insert own"
  on public.quiz_requests for insert
  with check ((select auth.uid()) = user_id);

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'delete-old-quiz-requests',
  '20 3 * * *',
  $$ delete from public.quiz_requests where created_at < now() - interval '1 day' $$
);
