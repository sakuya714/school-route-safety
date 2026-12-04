/* Add likes table support for Issue #30. */
create table if not exists public.likes (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id bigint not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, post_id)
);

alter table public.likes enable row level security;

drop policy if exists "Anyone can read likes" on public.likes;
create policy "Anyone can read likes"
  on public.likes for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can insert own likes" on public.likes;
create policy "Users can insert own likes"
  on public.likes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own likes" on public.likes;
create policy "Users can delete own likes"
  on public.likes for delete
  to authenticated
  using ((select auth.uid()) = user_id);
