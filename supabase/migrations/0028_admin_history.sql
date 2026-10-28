-- Admin page, part two (PRD 8.16): history that outlives the retention rules, exact daily activity, and the functions behind the charts.
--
-- 1. activity_days: one row per learner per day they used the app. It lets the admin page count active learners exactly. It holds a
--    date and a learner id, nothing else, and goes with the account when it is deleted.
-- 2. admin_daily_totals: chat messages are deleted after 30 days and Claude usage rows after 40, so each night (before those deletes)
--    their daily totals are copied here. A row is a date, a job name and numbers: no learner id, no text.
-- 3. Four functions for the admin charts. Numbers and dates only; callable only with the server's secret key (service_role).

create table public.activity_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create index activity_days_day_idx on public.activity_days (day);

-- Row level security is on with no policies: learners cannot read or write it. The server writes it with the secret key.
alter table public.activity_days enable row level security;

-- Days of use that can be worked out from what is already stored, so the charts do not start empty.
insert into public.activity_days (user_id, day)
select user_id, day from (
  select id as user_id, (created_at at time zone 'utc')::date as day from public.profiles
  union select user_id, (created_at at time zone 'utc')::date from public.chat_messages where role = 'user'
  union select user_id, (answered_at at time zone 'utc')::date from public.quiz_attempts
  union select user_id, (created_at at time zone 'utc')::date from public.speaking_attempts
  union select user_id, (started_at at time zone 'utc')::date from public.lesson_progress
  union select user_id, (updated_at at time zone 'utc')::date from public.lesson_progress
  union select user_id, (completed_at at time zone 'utc')::date from public.lesson_progress where completed_at is not null
) found
on conflict do nothing;

create table public.admin_daily_totals (
  day date not null,
  metric text not null check (metric in ('chat_messages', 'claude')),
  job text not null default '',
  calls bigint not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  cost_micros bigint not null default 0,
  primary key (day, metric, job)
);
alter table public.admin_daily_totals enable row level security;

-- Copies the totals of finished days (never today) into admin_daily_totals. Safe to run again: a day is rewritten from what is left.
create function public.admin_rollup_totals(from_day date default ((now() at time zone 'utc')::date - 3))
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.admin_daily_totals (day, metric, job, calls)
  select (created_at at time zone 'utc')::date, 'chat_messages', '', count(*)
  from public.chat_messages
  where role = 'user'
    and (created_at at time zone 'utc')::date >= from_day
    and (created_at at time zone 'utc')::date < (now() at time zone 'utc')::date
  group by 1
  on conflict (day, metric, job) do update set calls = excluded.calls;

  insert into public.admin_daily_totals (day, metric, job, calls, input_tokens, output_tokens, cost_micros)
  select (created_at at time zone 'utc')::date, 'claude', job, count(*), sum(input_tokens), sum(output_tokens), sum(cost_micros)
  from public.claude_usage
  where (created_at at time zone 'utc')::date >= from_day
    and (created_at at time zone 'utc')::date < (now() at time zone 'utc')::date
  group by 1, 3
  on conflict (day, metric, job) do update set
    calls = excluded.calls,
    input_tokens = excluded.input_tokens,
    output_tokens = excluded.output_tokens,
    cost_micros = excluded.cost_micros;
$$;

-- Everything that exists today, once.
select public.admin_rollup_totals('2000-01-01');

-- Nightly at 02:50 UTC, before chat messages (03:00) and Claude usage (03:35) are deleted.
select cron.schedule('admin-rollup-totals', '50 2 * * *', $$ select public.admin_rollup_totals() $$);

-- Totals for a range of days (both ends included, UTC days).
create function public.admin_range_totals(from_day date, to_day date)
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
    (select coalesce(sum(calls), 0)::bigint from public.admin_daily_totals
       where metric = 'chat_messages' and day between from_day and to_day and day < (now() at time zone 'utc')::date)
      + (select count(*) from public.chat_messages
           where role = 'user' and (created_at at time zone 'utc')::date between from_day and to_day
             and (created_at at time zone 'utc')::date >= (now() at time zone 'utc')::date),
    (select count(*) from public.speaking_attempts where (created_at at time zone 'utc')::date between from_day and to_day),
    (select count(*) from public.translator_requests where (created_at at time zone 'utc')::date between from_day and to_day)
$$;

-- One row per day in the range, for the sparklines and the daily active chart.
create function public.admin_daily_series(from_day date, to_day date)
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
    case when d::date < (now() at time zone 'utc')::date
      then coalesce((select t.calls from public.admin_daily_totals t where t.day = d::date and t.metric = 'chat_messages'), 0)
      else (select count(*) from public.chat_messages c where c.role = 'user' and (c.created_at at time zone 'utc')::date = d::date)
    end,
    (select count(*) from public.speaking_attempts s where (s.created_at at time zone 'utc')::date = d::date)
  from generate_series(from_day, to_day, interval '1 day') d
  order by 1
$$;

-- Claude cost by day and job: kept totals for finished days, live rows for today.
create function public.admin_claude_daily(from_day date, to_day date)
returns table (day date, job text, calls bigint, input_tokens bigint, output_tokens bigint, cost_micros bigint)
language sql
stable
security definer
set search_path = public
as $$
  select t.day, t.job, t.calls, t.input_tokens, t.output_tokens, t.cost_micros
  from public.admin_daily_totals t
  where t.metric = 'claude' and t.day between from_day and to_day and t.day < (now() at time zone 'utc')::date
  union all
  select (u.created_at at time zone 'utc')::date, u.job, count(*)::bigint, sum(u.input_tokens)::bigint, sum(u.output_tokens)::bigint, sum(u.cost_micros)::bigint
  from public.claude_usage u
  where (u.created_at at time zone 'utc')::date between from_day and to_day
    and (u.created_at at time zone 'utc')::date >= (now() at time zone 'utc')::date
  group by 1, 2
$$;

revoke all on function public.admin_rollup_totals(date) from public, anon, authenticated;
revoke all on function public.admin_range_totals(date, date) from public, anon, authenticated;
revoke all on function public.admin_daily_series(date, date) from public, anon, authenticated;
revoke all on function public.admin_claude_daily(date, date) from public, anon, authenticated;
grant execute on function public.admin_rollup_totals(date) to service_role;
grant execute on function public.admin_range_totals(date, date) to service_role;
grant execute on function public.admin_daily_series(date, date) to service_role;
grant execute on function public.admin_claude_daily(date, date) to service_role;

-- A short reference number for each piece of feedback, shown as FB-128. Existing rows are numbered when the column is added.
alter table public.feedback add column number bigint generated always as identity;
create unique index feedback_number_idx on public.feedback (number);
