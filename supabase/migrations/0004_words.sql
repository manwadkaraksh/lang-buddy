-- Milestone 2 (8.3): the shared dictionary cache, the learner's saved words and their FSRS cards.

-- Shared by all learners. Filled by the server (secret key) the first time a word is looked up.
create table public.dictionary_entries (
  id uuid primary key default gen_random_uuid(),
  lemma text not null,                       -- base form: Buch, gehen, schnell
  article text check (article in ('der', 'die', 'das')),
  plural text,
  part_of_speech text not null,
  english text not null,
  forms jsonb not null default '[]'::jsonb,  -- other spellings: Buches, Bücher, Büchern
  example text not null,
  note text,                                 -- one short A1-level remark
  source text not null default 'claude',
  looked_up_by uuid references auth.users (id) on delete set null, -- who paid for the Claude call (rate limit)
  created_at timestamptz not null default now(),
  unique (lemma, part_of_speech)
);

-- Lets us find an entry from any spelling a learner taps, without calling Claude.
create table public.dictionary_forms (
  form text not null,                        -- always lowercase
  entry_id uuid not null references public.dictionary_entries (id) on delete cascade,
  primary key (form, entry_id)
);

create index dictionary_entries_lookups_idx
  on public.dictionary_entries (looked_up_by, created_at desc);

alter table public.dictionary_entries enable row level security;
alter table public.dictionary_forms enable row level security;

-- Readable by any signed-in learner; no write policies, so only the secret key can write.
create policy "dictionary_entries: read when signed in"
  on public.dictionary_entries for select
  to authenticated
  using (true);

create policy "dictionary_forms: read when signed in"
  on public.dictionary_forms for select
  to authenticated
  using (true);

-- The learner's Wortschatz.
create table public.words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_id uuid references public.dictionary_entries (id) on delete set null,
  german text not null,                      -- the spelling the learner tapped
  lemma text not null,
  article text check (article in ('der', 'die', 'das')),
  plural text,
  part_of_speech text not null,
  english text not null,
  example text,
  source text not null check (source in ('chat', 'lesson', 'dictionary', 'translator')),
  created_at timestamptz not null default now(),
  unique (user_id, lemma, part_of_speech)
);

create index words_user_created_idx on public.words (user_id, created_at desc);

alter table public.words enable row level security;

create policy "words: read own"
  on public.words for select
  using ((select auth.uid()) = user_id);

create policy "words: insert own"
  on public.words for insert
  with check ((select auth.uid()) = user_id);

create policy "words: delete own"
  on public.words for delete
  using ((select auth.uid()) = user_id);

-- One FSRS card per saved word (the fields ts-fsrs needs to rebuild a card).
create table public.reviews (
  word_id uuid primary key references public.words (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  due timestamptz not null,
  stability double precision not null,
  difficulty double precision not null,
  elapsed_days integer not null default 0,
  scheduled_days integer not null default 0,
  learning_steps integer not null default 0,
  reps integer not null default 0,
  lapses integer not null default 0,
  state smallint not null default 0,         -- 0 New, 1 Learning, 2 Review, 3 Relearning
  last_review timestamptz
);

create index reviews_user_due_idx on public.reviews (user_id, due);

alter table public.reviews enable row level security;

create policy "reviews: read own"
  on public.reviews for select
  using ((select auth.uid()) = user_id);

create policy "reviews: insert own"
  on public.reviews for insert
  with check ((select auth.uid()) = user_id);

create policy "reviews: update own"
  on public.reviews for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
