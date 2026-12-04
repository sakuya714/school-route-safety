-- Issue #30: likes table and RLS policies.
-- Run in Supabase SQL Editor after the posts table is available.
-- posts.id and likes.post_id must both be uuid (the requirements define posts.id as uuid).

create table if not exists public.likes (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, post_id)
);

alter table public.likes enable row level security;

drop policy if exists "Anyone can read likes" on public.likes;
create policy "Anyone can read likes"
  on public.likes
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can insert own likes" on public.likes;
create policy "Users can insert own likes"
  on public.likes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own likes" on public.likes;
create policy "Users can delete own likes"
  on public.likes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
