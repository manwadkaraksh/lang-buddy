-- Milestone 4 (8.9): the learner's progress through the A1 course.
-- Lessons themselves are JSON files in the repo; this table only remembers where each learner is.

create table public.lesson_progress (
  user_id      uuid not null references auth.users (id) on delete cascade,
  lesson_id    text not null,                    -- 'a1-01', 'a1-e1'
  status       text not null default 'started' check (status in ('started', 'completed')),
  last_step_id text,                             -- a step id, so a content fix never sends a learner to the wrong step
  score        int,                              -- right answers in the latest attempt
  best_score   int,                              -- the highest score so far
  answers      jsonb not null default '{}'::jsonb, -- { "a1-01.q3": { "kind": "choice", "index": 1, "correct": true } }
  tasks_done   boolean[] not null default '{}',  -- the ticks on the real-world task checklist
  started_at   timestamptz not null default now(),
  completed_at timestamptz,
  updated_at   timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.lesson_progress enable row level security;

create policy "lesson_progress: own rows"
  on public.lesson_progress for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
