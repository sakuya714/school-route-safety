-- Issue #6: public image buckets with authenticated, per-user uploads.
-- Run this file in the Supabase SQL Editor for the project, then commit it to keep
-- the Storage configuration reproducible. Never use a service_role key in client code.

-- Buckets are public for image delivery. The Storage API enforces the 5 MiB limit
-- and MIME allowlist for uploads to these buckets.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'post-images',
    'post-images',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
  ),
  (
    'avatars',
    'avatars',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
  )
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Anyone may read objects in the public image buckets.
drop policy if exists "Public can read images" on storage.objects;
create policy "Public can read images"
on storage.objects
for select
to anon, authenticated
using (bucket_id in ('post-images', 'avatars'));

-- Authenticated users may upload only into a folder named with their own user ID.
-- Example object name: <auth.uid()>/photo.webp
drop policy if exists "Users can upload images to own folder" on storage.objects;
create policy "Users can upload images to own folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id in ('post-images', 'avatars')
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);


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


-- Issue #32: reports table and RLS policies.
-- 通報の確認（要件定義書 FR-08）：通報しても投稿は自動では消さない。
-- 管理者は Supabase の Table Editor で reports を開き、post_id・reason・created_at を見て、
-- 必要なら posts の該当行を確認して手動で削除する。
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


-- 投稿の本人削除ポリシー（Issue #34）。
-- Supabase SQL Editorで実行する。

drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts"
  on public.posts
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 投稿画像は投稿者自身のフォルダだけ削除できる。
drop policy if exists "Users can delete own post images" on storage.objects;
create policy "Users can delete own post images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
