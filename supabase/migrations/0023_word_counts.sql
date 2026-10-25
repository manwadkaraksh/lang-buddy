-- Scaling (PRD 8.13): the four numbers Today, Practice and Progress need about the learner's saved words, counted in the
-- database instead of reading every word. `security invoker`, so Row Level Security still applies, and it also filters on
-- the signed-in learner, like progress_counts. Each number follows the app's own rule exactly:
--   due               a review card due now or earlier, or the day the word was saved if it was never reviewed
--                     (countDueWords in lib/quiz/select-words.ts)
--   nouns             words with an article
--   nouns_with_plural nouns whose plural is not empty and not "-" (topicAvailability in lib/quiz/targets.ts)
create or replace function public.word_counts()
returns table (total integer, due integer, nouns integer, nouns_with_plural integer)
language sql
stable
security invoker
set search_path = public
as $$
  select
    count(*)::integer,
    (count(*) filter (where coalesce(r.due, w.created_at) <= now()))::integer,
    (count(*) filter (where w.article is not null))::integer,
    (count(*) filter (
       where w.article is not null
         and w.plural is not null
         and w.plural <> ''
         and regexp_replace(w.plural, '^\s+|\s+$', '', 'g') <> '-'
    ))::integer
  from public.words w
  left join public.reviews r on r.word_id = w.id
  where w.user_id = (select auth.uid())
$$;
