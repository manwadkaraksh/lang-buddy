-- Pre-launch: "Send feedback" in the account menu (PRD 8.14). One table for bug reports, ideas and everything else.
-- A row holds what the learner wrote and a little context added by the app (page, version, browser, window size, theme). It never holds
-- chat messages, words, notes, recordings or an email address. It belongs to the account and is deleted with it.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('bug', 'idea', 'other')),
  message text not null check (char_length(message) between 10 and 2000),
  page text not null default '' check (char_length(page) <= 200),
  app_version text not null default '' check (char_length(app_version) <= 80),
  browser text not null default '' check (char_length(browser) <= 80),
  viewport text not null default '' check (char_length(viewport) <= 16),
  theme text not null default '' check (theme in ('', 'light', 'dark')),
  status text not null default 'new' check (status in ('new', 'seen', 'done')),
  created_at timestamptz not null default now()
);

create index feedback_user_created_idx on public.feedback (user_id, created_at desc);
create index feedback_status_created_idx on public.feedback (status, created_at desc);

alter table public.feedback enable row level security;

-- A learner can add feedback and read their own (the hourly limit counts it). Nobody else can see it; the owner reads the table in the
-- Supabase dashboard, which bypasses row level security. Learners cannot change the status or delete a row.
create policy "feedback: read own"
  on public.feedback for select
  using ((select auth.uid()) = user_id);

create policy "feedback: insert own"
  on public.feedback for insert
  with check ((select auth.uid()) = user_id and status = 'new');
