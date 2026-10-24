-- Words saved from a lesson remember which lesson and module they came from, so the Collection can filter by them.
-- Words saved before this migration (and words from the dictionary, chat or translator) have none.

alter table public.words
  add column lesson_key text,        -- 'a1-05', or 'a1-e1' for an extra
  add column lesson_number text,     -- '5', or 'E1'
  add column module_number smallint; -- 1 to 9

alter table public.words
  add constraint words_lesson_only_from_lessons check (lesson_key is null or source = 'lesson');

create index words_lesson_idx on public.words (user_id, module_number, lesson_key);
