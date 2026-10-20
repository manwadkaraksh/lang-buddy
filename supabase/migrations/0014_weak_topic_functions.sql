-- Milestone 3 (6.2): the numbers behind the weak-topic ranking, counted in the database.
-- Reading the rows through the API would stop at Supabase's 1000-rows-per-request limit and silently undercount a busy
-- learner. Both functions are `security invoker` (Row Level Security applies) and also filter on the signed-in learner.

-- Quiz answers per topic since a date: how many, how many were wrong, and when the last mistake was.
create or replace function public.quiz_topic_stats(since timestamptz)
returns table (topic text, attempts integer, mistakes integer, last_mistake timestamptz)
language sql
stable
security invoker
set search_path = public
as $$
  select
    topic,
    count(*)::integer,
    (count(*) filter (where not correct))::integer,
    max(answered_at) filter (where not correct)
  from public.quiz_attempts
  where user_id = (select auth.uid()) and answered_at >= since
  group by topic
$$;

-- The separate days (UTC dates) on which the learner asked the tutor about each topic since a date. Several questions on
-- one day are one row, so the result is at most seven topics times the days in the window.
create or replace function public.chat_topic_days(since timestamptz)
returns table (topic text, day date)
language sql
stable
security invoker
set search_path = public
as $$
  select distinct topic, (created_at at time zone 'UTC')::date
  from public.chat_topic_events
  where user_id = (select auth.uid()) and created_at >= since
$$;
