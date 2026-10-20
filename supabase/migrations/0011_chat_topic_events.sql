-- Milestone 3 (6.2): one row per tutor question with its topic and no text.
-- It feeds the weak-topic ranking. Because it holds no message text, chat messages can be
-- deleted on their own schedule (30 days) without losing the signal. Rows are kept 60 days.

create table public.chat_topic_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  topic text not null check (topic in ('Articles', 'Cases', 'Verbs', 'Word order', 'Plurals', 'Pronunciation', 'Other')),
  created_at timestamptz not null default now()
);

create index chat_topic_events_user_created_idx
  on public.chat_topic_events (user_id, created_at desc);

alter table public.chat_topic_events enable row level security;

create policy "chat_topic_events: read own"
  on public.chat_topic_events for select
  using ((select auth.uid()) = user_id);

create policy "chat_topic_events: insert own"
  on public.chat_topic_events for insert
  with check ((select auth.uid()) = user_id);

-- "Clear history" in Ask removes these together with the messages.
create policy "chat_topic_events: delete own"
  on public.chat_topic_events for delete
  using ((select auth.uid()) = user_id);

-- Retention: delete rows older than 60 days, every night at 03:10 UTC.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'delete-old-chat-topic-events',
  '10 3 * * *',
  $$ delete from public.chat_topic_events where created_at < now() - interval '60 days' $$
);
