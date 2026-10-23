-- Milestone 4 (8.12): lessons count towards the streak and the weekly sentence.
-- Replaces the two functions from 0013. Everything else about them is unchanged: `security invoker`, an explicit filter
-- on the signed-in learner, and a day that starts at midnight in the learner's own time zone.

-- A lesson counts on the day it was started, the day it was last played and the day it was completed.
create or replace function public.activity_days(tz text, since timestamptz)
returns table (day date)
language sql
stable
security invoker
set search_path = public
as $$
  select (answered_at at time zone tz)::date
    from public.quiz_attempts
    where user_id = (select auth.uid()) and answered_at >= since
  union
  select (created_at at time zone tz)::date
    from public.words
    where user_id = (select auth.uid()) and created_at >= since
  union
  select (created_at at time zone tz)::date
    from public.chat_topic_events
    where user_id = (select auth.uid()) and created_at >= since
  union
  select (started_at at time zone tz)::date
    from public.lesson_progress
    where user_id = (select auth.uid()) and started_at >= since
  union
  select (updated_at at time zone tz)::date
    from public.lesson_progress
    where user_id = (select auth.uid()) and updated_at >= since
  union
  select (completed_at at time zone tz)::date
    from public.lesson_progress
    where user_id = (select auth.uid()) and completed_at is not null and completed_at >= since
$$;

-- The return shape gains `lessons_this_week`, so the old function has to be dropped first.
drop function if exists public.progress_counts(date, text);

create function public.progress_counts(week_start date, tz text)
returns table (answers_this_week integer, words_this_week integer, words_total integer, lessons_this_week integer)
language sql
stable
security invoker
set search_path = public
as $$
  select
    (select count(*)::integer from public.quiz_attempts
       where user_id = (select auth.uid()) and (answered_at at time zone tz)::date >= week_start),
    (select count(*)::integer from public.words
       where user_id = (select auth.uid()) and (created_at at time zone tz)::date >= week_start),
    (select count(*)::integer from public.words
       where user_id = (select auth.uid())),
    (select count(*)::integer from public.lesson_progress
       where user_id = (select auth.uid()) and completed_at is not null
         and (completed_at at time zone tz)::date >= week_start)
$$;
