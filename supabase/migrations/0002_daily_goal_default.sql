-- Onboarding now offers 10, 20 or 30 minutes with 10 preselected.
alter table public.profiles alter column daily_goal_minutes set default 10;
