-- Milestone 3 (8.8): quizzes built from notes. A note question is a fill-in-the-blank taken from a note's own
-- example sentence or conjugation table. It is saved with the note's id (the column already exists) and the
-- new question type 'note_blank'.

alter table public.quiz_attempts
  drop constraint quiz_attempts_question_type_check;

alter table public.quiz_attempts
  add constraint quiz_attempts_question_type_check
  check (question_type in ('meaning', 'article', 'blank', 'plural', 'note_blank'));
