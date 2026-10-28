-- Admin page (PRD 8.15). One flag on the profile says who may open /admin, and two functions give the admin page its totals.
--
-- The flag can never be set from a learner session. The "update own" policy lets a learner change their own profile, so without
-- the trigger below a learner could make themselves an admin. The trigger refuses any change to is_admin made with a learner's
-- session (auth.uid() is set) and forces the flag to false on a learner's own insert. It can still be set in the Supabase dashboard
-- (SQL editor) or by the server's secret key, where there is no learner session.
alter table public.profiles add column is_admin boolean not null default false;

create function public.guard_profile_admin_flag()
returns trigger
language plpgsql
as $$
begin
  if (select auth.uid()) is not null then
    if tg_op = 'INSERT' then
      new.is_admin := false;
    elsif new.is_admin is distinct from old.is_admin then
      raise exception 'is_admin cannot be changed from a learner session';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_admin_flag
  before insert or update on public.profiles
  for each row execute function public.guard_profile_admin_flag();

-- One row per learner with counts and the time of their last activity. No text of any kind: no chat messages, words, notes,
-- answers or recordings, only numbers and dates. Callable only by the server's secret key (service_role).
create function public.admin_learner_stats()
returns table (
  user_id uuid,
  display_name text,
  level text,
  created_at timestamptz,
  words_saved bigint,
  quiz_answers bigint,
  quiz_correct bigint,
  chat_messages bigint,
  speaking_attempts bigint,
  last_active timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.display_name,
    p.level,
    p.created_at,
    (select count(*) from public.words w where w.user_id = p.id),
    (select count(*) from public.quiz_attempts q where q.user_id = p.id),
    (select count(*) from public.quiz_attempts q where q.user_id = p.id and q.correct),
    (select count(*) from public.chat_messages c where c.user_id = p.id and c.role = 'user'),
    (select count(*) from public.speaking_attempts s where s.user_id = p.id),
    greatest(
      p.created_at,
      (select max(l.updated_at) from public.lesson_progress l where l.user_id = p.id),
      (select max(q.answered_at) from public.quiz_attempts q where q.user_id = p.id),
      (select max(c.created_at) from public.chat_messages c where c.user_id = p.id),
      (select max(s.created_at) from public.speaking_attempts s where s.user_id = p.id)
    )
  from public.profiles p
$$;

-- App-wide totals for the overview. Numbers only.
create function public.admin_overview(week_start timestamptz)
returns table (
  learners bigint,
  new_this_week bigint,
  active_this_week bigint,
  lessons_completed bigint,
  quiz_answers_this_week bigint,
  chat_messages_this_week bigint,
  speaking_attempts_this_week bigint,
  translations_this_week bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*) from public.profiles),
    (select count(*) from public.profiles where created_at >= week_start),
    (select count(distinct u) from (
      select user_id as u from public.lesson_progress where updated_at >= week_start
      union select user_id from public.quiz_attempts where answered_at >= week_start
      union select user_id from public.chat_messages where created_at >= week_start
      union select user_id from public.speaking_attempts where created_at >= week_start
    ) active),
    (select count(*) from public.lesson_progress where status = 'completed'),
    (select count(*) from public.quiz_attempts where answered_at >= week_start),
    (select count(*) from public.chat_messages where role = 'user' and created_at >= week_start),
    (select count(*) from public.speaking_attempts where created_at >= week_start),
    (select count(*) from public.translator_requests where created_at >= week_start)
$$;

revoke all on function public.admin_learner_stats() from public, anon, authenticated;
revoke all on function public.admin_overview(timestamptz) from public, anon, authenticated;
grant execute on function public.admin_learner_stats() to service_role;
grant execute on function public.admin_overview(timestamptz) to service_role;

-- The owner becomes the first admin in the Supabase SQL editor, once, with their own sign-in email:
--   update public.profiles set is_admin = true where id = (select id from auth.users where email = 'you@example.com');
