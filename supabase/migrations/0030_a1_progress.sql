-- The A1 vocabulary quiz (PRD 8.8): each learner's progress on every word and phrase of the A1 word list
-- (content/a1/vocabulary.json, ids such as 'w.bahnhof'). Separate from the Collection: taking the quiz never adds
-- words to it. Same FSRS fields as reviews, plus how many answers in a row were right.

create table public.a1_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null check (item_id ~ '^w\.[a-z0-9-]+$'),
  due timestamptz not null,
  stability double precision not null,
  difficulty double precision not null,
  elapsed_days integer not null default 0,
  scheduled_days integer not null default 0,
  learning_steps integer not null default 0,
  reps integer not null default 0,
  lapses integer not null default 0,
  state smallint not null default 0,         -- 0 New, 1 Learning, 2 Review, 3 Relearning
  last_review timestamptz,
  correct_streak integer not null default 0, -- known: two or more in a row and in long-term review
  primary key (user_id, item_id)
);

create index a1_progress_user_due_idx on public.a1_progress (user_id, due);

alter table public.a1_progress enable row level security;

create policy "a1_progress: read own"
  on public.a1_progress for select
  using ((select auth.uid()) = user_id);

create policy "a1_progress: insert own"
  on public.a1_progress for insert
  with check ((select auth.uid()) = user_id);

create policy "a1_progress: update own"
  on public.a1_progress for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- A1 answers also count in Progress and Focus next, under their own topic, with the list item they were about.
alter table public.quiz_attempts add column vocab_item_id text;

alter table public.quiz_attempts
  drop constraint quiz_attempts_question_type_check;

alter table public.quiz_attempts
  add constraint quiz_attempts_question_type_check
  check (question_type in ('meaning', 'article', 'blank', 'plural', 'note_blank', 'lesson_question', 'a1_word'));
