-- Milestone 2 (8.2): tutor chat history.
-- Kept for 30 days only (see the cron job at the bottom). Anything worth keeping
-- long-term is saved as a note or a word, which live in their own tables.

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  conversation_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  -- true for a declined question and its fixed reply; these are never sent
  -- back to Claude as history, so declined turns cost nothing on later turns.
  is_off_topic boolean not null default false,
  created_at timestamptz not null default now()
);

create index chat_messages_user_created_idx
  on public.chat_messages (user_id, created_at desc);
create index chat_messages_conversation_idx
  on public.chat_messages (conversation_id, created_at);

alter table public.chat_messages enable row level security;

create policy "chat_messages: read own"
  on public.chat_messages for select
  using ((select auth.uid()) = user_id);

create policy "chat_messages: insert own"
  on public.chat_messages for insert
  with check ((select auth.uid()) = user_id);

create policy "chat_messages: update own"
  on public.chat_messages for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "chat_messages: delete own"
  on public.chat_messages for delete
  using ((select auth.uid()) = user_id);

-- Retention: delete messages older than 30 days, every night at 03:00 UTC.
-- pg_cron ships with Supabase; scheduling by name makes this safe to re-run.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'delete-old-chat-messages',
  '0 3 * * *',
  $$ delete from public.chat_messages where created_at < now() - interval '30 days' $$
);
