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
