-- Milestone 1: one profile row per learner.
-- Row Level Security (RLS) makes Postgres itself enforce "users only see their
-- own row", so the browser can talk to the database with the publishable key.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,                       -- null until onboarding is finished
  native_language text not null default 'en',
  target_language text not null default 'de',
  level text not null default 'A1',
  daily_goal_minutes integer not null default 15
    check (daily_goal_minutes between 5 and 120),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own"
  on public.profiles for select
  using ((select auth.uid()) = id);

create policy "profiles: insert own"
  on public.profiles for insert
  with check ((select auth.uid()) = id);

create policy "profiles: update own"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Create the profile automatically when someone signs up. "security definer"
-- lets the trigger write even though the new user has no session yet.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
