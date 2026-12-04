-- Issue #32: reports table and RLS policies.
create table if not exists public.reports (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now(),
  unique (user_id, post_id)
);

alter table public.reports enable row level security;

drop policy if exists "Authenticated users can view own reports" on public.reports;
create policy "Authenticated users can view own reports"
  on public.reports
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own reports" on public.reports;
create policy "Users can insert own reports"
  on public.reports
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
