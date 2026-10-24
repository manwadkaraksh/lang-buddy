-- Lesson notes: every lesson of the course gets a curated note, tagged with the lesson and module it belongs to so the
-- Notes screen can filter by them. Two new topics, "Phrases" and "Numbers & time", cover lessons that are not about
-- grammar. The old `lesson_id uuid` column is not used (lessons are JSON files with ids such as 'a1-05').

alter table public.notes
  add column lesson_key text,        -- 'a1-05', or 'a1-e1' for an extra
  add column lesson_number text,     -- '5', or 'E1'
  add column module_number smallint; -- 1 to 9

-- Only curated notes belong to a lesson.
alter table public.notes
  add constraint notes_lesson_only_curated check (lesson_key is null or owner_id is null);

create index notes_lesson_idx on public.notes (module_number, lesson_key);

-- The topic list grows in three tables. Their old checks have generated names, so find them by what they check.
do $$
declare
  r record;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conname
    from pg_constraint c
    where c.contype = 'c'
      and c.conrelid in ('public.notes'::regclass, 'public.quiz_attempts'::regclass, 'public.chat_topic_events'::regclass)
      and pg_get_constraintdef(c.oid) like '%topic%'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

alter table public.notes
  add constraint notes_topic_check check (topic in ('Articles', 'Cases', 'Verbs', 'Word order', 'Plurals', 'Phrases', 'Numbers & time', 'Pronunciation', 'Other'));
alter table public.quiz_attempts
  add constraint quiz_attempts_topic_check check (topic in ('Articles', 'Cases', 'Verbs', 'Word order', 'Plurals', 'Phrases', 'Numbers & time', 'Pronunciation', 'Other'));
alter table public.chat_topic_events
  add constraint chat_topic_events_topic_check check (topic in ('Articles', 'Cases', 'Verbs', 'Word order', 'Plurals', 'Phrases', 'Numbers & time', 'Pronunciation', 'Other'));
