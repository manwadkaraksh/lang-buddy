-- Pre-launch (PRD section 10): a spending guard for Claude. Every Claude call writes one row here (the job, the model, token counts and
-- the cost in millionths of a euro), so the app can stop its Claude features when a monthly or daily budget is used up.
-- A row never holds a learner id, an email or any text: it is a cost counter, nothing more.
create table public.claude_usage (
  id uuid primary key default gen_random_uuid(),
  job text not null,
  model text not null,
  input_tokens integer not null check (input_tokens >= 0),
  output_tokens integer not null check (output_tokens >= 0),
  cache_read_tokens integer not null default 0 check (cache_read_tokens >= 0),
  cost_micros bigint not null check (cost_micros >= 0),
  created_at timestamptz not null default now()
);

create index claude_usage_created_idx on public.claude_usage (created_at);

-- Row level security is on and there are no policies: learners can neither read nor write this table. Rows are written by the
-- server with the secret key, which bypasses row level security.
alter table public.claude_usage enable row level security;

-- The budget check needs totals across all learners, which row level security hides. This function returns two numbers
-- (this month and today, in millionths of a euro), never rows, so it is safe to call as a signed-in learner.
create or replace function public.claude_spend(month_start timestamptz, day_start timestamptz)
returns table (month_micros bigint, day_micros bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce(sum(cost_micros), 0)::bigint,
    coalesce(sum(cost_micros) filter (where created_at >= day_start), 0)::bigint
  from public.claude_usage
  where created_at >= month_start
$$;

revoke all on function public.claude_spend(timestamptz, timestamptz) from public;
grant execute on function public.claude_spend(timestamptz, timestamptz) to authenticated;

-- Retention: the monthly total needs the whole current month, so rows are kept 40 days (nightly at 03:35 UTC).
select cron.schedule(
  'delete-old-claude-usage',
  '35 3 * * *',
  $$ delete from public.claude_usage where created_at < now() - interval '40 days' $$
);
