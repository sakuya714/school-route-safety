-- Issue #6: public image buckets with authenticated, per-user uploads.
-- Run this file in the Supabase SQL Editor for the project.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('post-images', 'post-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']::text[]),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']::text[])
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read images" on storage.objects;
create policy "Public can read images"
on storage.objects for select to anon, authenticated
using (bucket_id in ('post-images', 'avatars'));

drop policy if exists "Users can upload images to own folder" on storage.objects;
create policy "Users can upload images to own folder"
on storage.objects for insert to authenticated
with check (
  bucket_id in ('post-images', 'avatars')
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
