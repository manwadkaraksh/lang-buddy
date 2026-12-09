-- Exam writing in Notes (PRD 8.7): a curated lesson note carries the lesson's own email, letter, text messages or form,
-- shown in its real shape (the A1 and A2 writing tasks). The seed script copies them from the lesson files, so the note
-- and the lesson never disagree. Only curated notes have them; a learner's own note keeps an empty list.

alter table public.notes
  add column written jsonb not null default '[]'::jsonb;

alter table public.notes
  add constraint notes_written_is_list check (jsonb_typeof(written) = 'array'),
  add constraint notes_written_only_curated check (owner_id is null or written = '[]'::jsonb);
