-- Milestone 2 (8.7): notes. System notes (the Grammar Guide) have no owner and are written only with
-- the secret key by the seed script. Personal notes belong to one learner. Bookmarks point a learner
-- at a system note.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  -- null = system note
  owner_id uuid references auth.users (id) on delete cascade,
  -- a stable key so the seed script can update a system note in place
  seed_key text unique,
  title text not null,
  rule text not null,
  body text not null default '',
  -- [{ "german": "...", "english": "..." }]
  examples jsonb not null default '[]'::jsonb,
  exceptions text not null default '',
  topic text not null check (topic in ('Articles', 'Cases', 'Verbs', 'Word order', 'Plurals', 'Pronunciation', 'Other')),
  level text not null default 'A1',
  tags text[] not null default '{}',
  source text not null check (source in ('system', 'chat', 'lesson', 'manual')),
  lesson_id uuid,
  -- 'simple' on purpose: notes mix English and German, and neither language's stemming fits both
  search tsvector generated always as (
    to_tsvector('simple', title || ' ' || rule || ' ' || body || ' ' || exceptions)
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- only system notes have no owner
  constraint notes_system_has_no_owner check ((owner_id is null) = (source = 'system'))
);

create index notes_search_idx on public.notes using gin (search);
create index notes_owner_topic_idx on public.notes (owner_id, topic);

alter table public.notes enable row level security;

-- Signed-in learners read system notes and their own.
create policy "notes: read system and own"
  on public.notes for select
  to authenticated
  using (owner_id is null or owner_id = (select auth.uid()));

-- Learners write only their own notes, and only as manual or chat notes (never as system notes).
create policy "notes: insert own"
  on public.notes for insert
  to authenticated
  with check (owner_id = (select auth.uid()) and source in ('manual', 'chat'));

create policy "notes: update own"
  on public.notes for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and source in ('manual', 'chat'));

create policy "notes: delete own"
  on public.notes for delete
  to authenticated
  using (owner_id = (select auth.uid()));

create table public.saved_notes (
  user_id uuid not null references auth.users (id) on delete cascade,
  note_id uuid not null references public.notes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, note_id)
);

alter table public.saved_notes enable row level security;

create policy "saved_notes: read own"
  on public.saved_notes for select
  to authenticated
  using (user_id = (select auth.uid()));

-- A bookmark can only point at a system note.
create policy "saved_notes: insert own"
  on public.saved_notes for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.notes n where n.id = note_id and n.owner_id is null)
  );

create policy "saved_notes: delete own"
  on public.saved_notes for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Full-text search over system notes. query_text is a ready-made tsquery of letters only, such as
-- 'dativ:* | geben:*', built by the app (any matching word counts, best matches first).
create function public.search_system_notes(
  query_text text,
  topic_filter text default null,
  result_limit integer default 20
)
returns setof public.notes
language sql
stable
security invoker
as $$
  select n.*
  from public.notes n
  where n.owner_id is null
    and n.search @@ to_tsquery('simple', query_text)
    and (topic_filter is null or n.topic = topic_filter)
  order by ts_rank(n.search, to_tsquery('simple', query_text)) desc, n.title
  limit least(result_limit, 50);
$$;
