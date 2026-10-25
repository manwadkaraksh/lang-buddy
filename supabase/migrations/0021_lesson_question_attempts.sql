-- Beginner support (module review): a review question comes from a lesson's quiz, so it has no word or note behind it.
-- It is saved in quiz_attempts like every other answer, with the lesson id (the column already exists), the lesson note's
-- topic, and the new question type 'lesson_question', so weak topics see these answers too.

alter table public.quiz_attempts
  drop constraint quiz_attempts_question_type_check;

alter table public.quiz_attempts
  add constraint quiz_attempts_question_type_check
  check (question_type in ('meaning', 'article', 'blank', 'plural', 'note_blank', 'lesson_question'));
