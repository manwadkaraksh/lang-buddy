-- Fixes a gap in the admin history functions of 0028.
--
-- They read kept daily totals (admin_daily_totals) for days before today and live rows for today only. The totals are copied once a night
-- at 02:50 UTC, so a day that had just ended was in neither place until then: from midnight UTC until 02:50 yesterday's chat messages and
-- Claude spend vanished from the admin page (and would stay missing if the nightly job ever failed).
--
-- The rule now is per day: use the kept totals when that day has them, otherwise read the live rows. A day's totals are only written after
-- the day has ended, so they are complete, and a day is never counted twice. Same functions, same shapes, so nothing else changes.

create or replace function public.admin_range_totals(from_day date, to_day date)
returns table (
  learners bigint,
  new_learners bigint,
  active_learners bigint,
  lessons_completed bigint,
  quiz_answers bigint,
  chat_messages bigint,
  speaking_attempts bigint,
  translations bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*) from public.profiles where (created_at at time zone 'utc')::date <= to_day),
    (select count(*) from public.profiles where (created_at at time zone 'utc')::date between from_day and to_day),
    (select count(distinct user_id) from public.activity_days where day between from_day and to_day),
    (select count(*) from public.lesson_progress where completed_at is not null and (completed_at at time zone 'utc')::date between from_day and to_day),
    (select count(*) from public.quiz_attempts where (answered_at at time zone 'utc')::date between from_day and to_day),
    (select coalesce(sum(
        coalesce(
          (select t.calls from public.admin_daily_totals t where t.metric = 'chat_messages' and t.day = d::date),
          (select count(*) from public.chat_messages c where c.role = 'user' and (c.created_at at time zone 'utc')::date = d::date)
        )
      ), 0)::bigint
      from generate_series(from_day, to_day, interval '1 day') d),
    (select count(*) from public.speaking_attempts where (created_at at time zone 'utc')::date between from_day and to_day),
    (select count(*) from public.translator_requests where (created_at at time zone 'utc')::date between from_day and to_day)
$$;

create or replace function public.admin_daily_series(from_day date, to_day date)
returns table (
  day date,
  new_learners bigint,
  active_learners bigint,
  lessons_completed bigint,
  quiz_answers bigint,
  chat_messages bigint,
  speaking_attempts bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    d::date,
    (select count(*) from public.profiles p where (p.created_at at time zone 'utc')::date = d::date),
    (select count(*) from public.activity_days a where a.day = d::date),
    (select count(*) from public.lesson_progress l where l.completed_at is not null and (l.completed_at at time zone 'utc')::date = d::date),
    (select count(*) from public.quiz_attempts q where (q.answered_at at time zone 'utc')::date = d::date),
    coalesce(
      (select t.calls from public.admin_daily_totals t where t.day = d::date and t.metric = 'chat_messages'),
      (select count(*) from public.chat_messages c where c.role = 'user' and (c.created_at at time zone 'utc')::date = d::date)
    ),
    (select count(*) from public.speaking_attempts s where (s.created_at at time zone 'utc')::date = d::date)
  from generate_series(from_day, to_day, interval '1 day') d
  order by 1
$$;

create or replace function public.admin_claude_daily(from_day date, to_day date)
returns table (day date, job text, calls bigint, input_tokens bigint, output_tokens bigint, cost_micros bigint)
language sql
stable
security definer
set search_path = public
as $$
  select t.day, t.job, t.calls, t.input_tokens, t.output_tokens, t.cost_micros
  from public.admin_daily_totals t
  where t.metric = 'claude' and t.day between from_day and to_day
  union all
  select (u.created_at at time zone 'utc')::date, u.job, count(*)::bigint, sum(u.input_tokens)::bigint, sum(u.output_tokens)::bigint, sum(u.cost_micros)::bigint
  from public.claude_usage u
  where (u.created_at at time zone 'utc')::date between from_day and to_day
    and not exists (
      select 1 from public.admin_daily_totals t
      where t.metric = 'claude' and t.day = (u.created_at at time zone 'utc')::date
    )
  group by 1, 2
$$;

-- create or replace keeps the grants of 0028, but they are stated again so this file stands on its own.
revoke all on function public.admin_range_totals(date, date) from public, anon, authenticated;
revoke all on function public.admin_daily_series(date, date) from public, anon, authenticated;
revoke all on function public.admin_claude_daily(date, date) from public, anon, authenticated;
grant execute on function public.admin_range_totals(date, date) to service_role;
grant execute on function public.admin_daily_series(date, date) to service_role;
grant execute on function public.admin_claude_daily(date, date) to service_role;
