-- Milestone 3 (8.12): the numbers behind the Progress screen.
-- They are SQL functions rather than app queries because Supabase returns at most 1000 rows per request,
-- which would silently cut off a busy learner's history. All three are `security invoker`, so Row Level
-- Security still applies, and each also filters on the signed-in learner explicitly.
-- `tz` is the learner's IANA time zone (for example Asia/Kolkata): a day starts at midnight there, not in UTC.

-- The days on which the learner did something: answered a quiz question, saved a word, or asked the tutor a
-- question that was tagged with a topic. (Chat messages themselves are deleted after 30 days, so they are not used.)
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
$$;

-- Counts for "this week" (from `week_start`, a Monday in the learner's time zone) and the total words saved.
create or replace function public.progress_counts(week_start date, tz text)
returns table (answers_this_week integer, words_this_week integer, words_total integer)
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
       where user_id = (select auth.uid()))
$$;

-- Quiz answers and right answers per topic since a date.
create or replace function public.quiz_accuracy_by_topic(since timestamptz)
returns table (topic text, attempts integer, correct integer)
language sql
stable
security invoker
set search_path = public
as $$
  select topic, count(*)::integer, (count(*) filter (where correct))::integer
    from public.quiz_attempts
    where user_id = (select auth.uid()) and answered_at >= since
    group by topic
$$;
