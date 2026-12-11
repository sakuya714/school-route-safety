-- ============================================================================
-- まもるーと：Supabase の DB・権限・画像の置き場所の設定（要件定義書 14章・NFR-04）
--
-- 使い方：Supabase の画面 → SQL Editor → このファイルを全部貼って「Run」。
--   何回流しても同じ状態になるように書いてある（あるものは作り直す・足りないものだけ足す）。
--   設定を変えたら、このファイルも直して PR を出す（DB の画面だけで変えない）。
--
-- 中身（上から順に流れる）
--   1. テーブル（profiles・posts・likes・reports）            Issue #4
--   2. 新規登録したら profiles に1行作る仕組み                  Issue #7
--   3. 更新日時（updated_at）を自動で入れる仕組み
--   4. RLS（行ごとの権限。データを守る本当の仕組み）            Issue #5・#30・#32・#34
--   5. 画像の置き場所（Storage）と権限                          Issue #6
--   6. アカウント削除（設定ページから呼ぶ）                     Issue #43
--
-- ※ service_role key / secret key は、ここにもコードにも絶対に書かない。
-- ============================================================================


-- ============================================================================
-- 1. テーブル
-- ============================================================================

-- --- profiles：ユーザーのプロフィール（id は Supabase Auth のユーザーID と同じ） ---
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '名前未設定',
  avatar_url text,
  school_grade text, -- 子どもの学年（未確定。必須にしない。要件定義書 22.4）
  school_area text,  -- 通学区域（未確定。必須にしない）
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- --- posts：危険地点の投稿 ---
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text not null,
  danger_level text not null,
  latitude double precision not null,
  longitude double precision not null,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- --- likes：いいね（1人1投稿1回） ---
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- --- reports：通報 ---
-- 通報しても投稿は自動では消さない（FR-08）。管理者は Supabase の Table Editor で
-- reports を開き、post_id・reason・created_at を見て、必要なら posts の該当行を手で消す。
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  reason text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- すでにテーブルがあった場合に備えて、形を上の定義にそろえる
-- （Supabase の画面で先にテーブルを作っていたので、その違いをここで直す）
-- ----------------------------------------------------------------------------

-- 日時の列を「タイムゾーンつき」（timestamptz）にする
do $$
declare
  target record;
begin
  for target in
    select table_name, column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name in ('profiles', 'posts', 'likes', 'reports')
      and column_name in ('created_at', 'updated_at')
      and data_type = 'timestamp without time zone'
  loop
    execute format(
      'alter table public.%I alter column %I type timestamptz using %I at time zone ''UTC''',
      target.table_name, target.column_name, target.column_name
    );
  end loop;
end $$;

-- ユーザーID・投稿ID に「ランダムな ID を自動で入れる」初期値が付いていたら外す
-- （付いたままだと、入れ忘れたときに存在しない人・投稿の ID が勝手に入ってしまう）
alter table public.profiles alter column id drop default;
alter table public.posts alter column user_id drop default;
alter table public.likes alter column user_id drop default;
alter table public.likes alter column post_id drop default;
alter table public.reports alter column user_id drop default;
alter table public.reports alter column post_id drop default;

-- profiles の主キーを id だけにし、アイコン（avatar_url）は空でもよいことにする
do $$
declare
  pk_name text;
  pk_size int;
begin
  select con.conname, array_length(con.conkey, 1)
  into pk_name, pk_size
  from pg_constraint con
  where con.conrelid = 'public.profiles'::regclass
    and con.contype = 'p';

  if pk_name is not null and pk_size <> 1 then
    execute format('alter table public.profiles drop constraint %I', pk_name);
    pk_name := null;
  end if;
  if pk_name is null then
    alter table public.profiles add constraint profiles_pkey primary key (id);
  end if;
end $$;
alter table public.profiles alter column avatar_url drop not null;

-- 中身が必要な列は空にできないようにする（日時が空の行があれば、先に今の時刻で埋める）
update public.profiles set created_at = now() where created_at is null;
update public.profiles set updated_at = now() where updated_at is null;
update public.posts set created_at = now() where created_at is null;
update public.posts set updated_at = now() where updated_at is null;
update public.likes set created_at = now() where created_at is null;
update public.reports set created_at = now() where created_at is null;
alter table public.profiles alter column created_at set not null;
alter table public.profiles alter column updated_at set not null;
alter table public.posts alter column title set not null;
alter table public.posts alter column description set not null;
alter table public.posts alter column danger_level set not null;
alter table public.posts alter column latitude set not null;
alter table public.posts alter column longitude set not null;
alter table public.posts alter column created_at set not null;
alter table public.posts alter column updated_at set not null;
alter table public.likes alter column post_id set not null;
alter table public.likes alter column created_at set not null;
alter table public.reports alter column post_id set not null;
alter table public.reports alter column reason set not null;
alter table public.reports alter column created_at set not null;

-- ユーザーID を Supabase Auth のユーザーとつなぐ（ユーザーを消したら、その人の行も消える）
do $$
declare
  target record;
begin
  for target in
    select * from (values
      ('profiles', 'id'),
      ('posts', 'user_id'),
      ('likes', 'user_id'),
      ('reports', 'user_id')
    ) as t (table_name, column_name)
  loop
    if not exists (
      select 1
      from pg_constraint con
      join pg_attribute att on att.attrelid = con.conrelid and att.attnum = any (con.conkey)
      where con.conrelid = format('public.%I', target.table_name)::regclass
        and con.contype = 'f'
        and con.confrelid = 'auth.users'::regclass
        and att.attname = target.column_name
    ) then
      execute format(
        'alter table public.%I add constraint %I foreign key (%I) references auth.users (id) on delete cascade',
        target.table_name, target.table_name || '_' || target.column_name || '_fkey', target.column_name
      );
    end if;
  end loop;
end $$;

-- --- 初期値をそろえる ---
alter table public.profiles alter column display_name set default '名前未設定';
alter table public.profiles alter column created_at set default now();
alter table public.profiles alter column updated_at set default now();
alter table public.posts alter column id set default gen_random_uuid();
alter table public.posts alter column created_at set default now();
alter table public.posts alter column updated_at set default now();
alter table public.likes alter column id set default gen_random_uuid();
alter table public.likes alter column created_at set default now();
alter table public.reports alter column id set default gen_random_uuid();
alter table public.reports alter column created_at set default now();

-- --- 投稿を消したら、その投稿のいいね・通報も一緒に消えるようにする ---
-- （これが無いと、いいねが付いた投稿を消そうとしたときにエラーになる）
-- いまある「likes.post_id → posts」「reports.post_id → posts」のつながりを消して、作り直す。
do $$
declare
  target record;
begin
  for target in
    select con.conname, rel.relname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    join pg_attribute att on att.attrelid = con.conrelid and att.attnum = any (con.conkey)
    where nsp.nspname = 'public'
      and rel.relname in ('likes', 'reports')
      and con.contype = 'f'
      and att.attname = 'post_id'
  loop
    execute format('alter table public.%I drop constraint %I', target.relname, target.conname);
  end loop;
end $$;

alter table public.likes
  add constraint likes_post_id_fkey
  foreign key (post_id) references public.posts (id) on delete cascade;
alter table public.reports
  add constraint reports_post_id_fkey
  foreign key (post_id) references public.posts (id) on delete cascade;

-- --- 同じ人が同じ投稿に2回いいね・通報できないようにする（FR-07） ---
create unique index if not exists likes_user_post_unique on public.likes (user_id, post_id);
create unique index if not exists reports_user_post_unique on public.reports (user_id, post_id);

-- --- 入ってよい値の決まり（画面のチェックをすり抜けても DB で止める。要件定義書 15章） ---
-- 画面で作った古い決まり（例：危険度が 'midium' と綴り間違いのもの）が残らないよう、
-- 4つのテーブルの決まり（check）をいったん全部消してから作り直す
do $$
declare
  target record;
begin
  for target in
    select con.conname, rel.relname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    where nsp.nspname = 'public'
      and rel.relname in ('profiles', 'posts', 'likes', 'reports')
      and con.contype = 'c'
  loop
    execute format('alter table public.%I drop constraint %I', target.relname, target.conname);
  end loop;
end $$;

alter table public.posts add constraint posts_title_check
  check (char_length(btrim(title)) between 1 and 50);

alter table public.posts add constraint posts_description_check
  check (char_length(btrim(description)) >= 1);

alter table public.posts add constraint posts_danger_level_check
  check (danger_level in ('high', 'medium', 'low'));

alter table public.posts add constraint posts_location_check
  check (latitude between -90 and 90 and longitude between -180 and 180);

alter table public.profiles add constraint profiles_display_name_check
  check (char_length(btrim(display_name)) between 1 and 30);

alter table public.reports add constraint reports_reason_check
  check (reason in ('trick', 'misinformation', 'inappropriate_image', 'unrelated', 'other'));


-- ============================================================================
-- 2. 新規登録したら profiles に1行作る（Issue #7）
-- ============================================================================
-- 新規登録の画面（js/pages/signup.js）は、表示名を options.data.display_name で渡す。
-- それが auth.users の raw_user_meta_data に入るので、ここで取り出して profiles に入れる。
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  name text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
begin
  if name = '' then
    name := '名前未設定';
  end if;
  insert into public.profiles (id, display_name)
  values (new.id, left(name, 30))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- この仕組みを入れる前に登録した人の分も、profiles に1行ずつ作っておく
insert into public.profiles (id, display_name)
select
  u.id,
  left(coalesce(nullif(btrim(u.raw_user_meta_data ->> 'display_name'), ''), '名前未設定'), 30)
from auth.users u
on conflict (id) do nothing;


-- ============================================================================
-- 3. 更新したら updated_at を今の時刻にする
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();


-- ============================================================================
-- 4. RLS（行ごとの権限）。画面のチェックだけでは守れないので、ここが本当の守り
-- ============================================================================
-- 4つのテーブルの権限を、いったん全部消してから作り直す
-- （画面で作った古い権限が残っていると、思わぬ操作が通ってしまうため）
do $$
declare
  target record;
begin
  for target in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'posts', 'likes', 'reports')
  loop
    execute format('drop policy %I on public.%I', target.policyname, target.tablename);
  end loop;
end $$;

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.reports enable row level security;

-- --- profiles：だれでも読める（投稿者の表示名を出すため）／自分の行だけ作成・更新できる ---
create policy "profiles: だれでも読める"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "profiles: 自分の行だけ作れる"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles: 自分の行だけ更新できる"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- --- posts：だれでも読める（未ログインでもマップを見られる。8.1）／自分の投稿だけ作成・編集・削除 ---
create policy "posts: だれでも読める"
  on public.posts for select
  to anon, authenticated
  using (true);

create policy "posts: 自分の投稿だけ作れる"
  on public.posts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "posts: 自分の投稿だけ編集できる"
  on public.posts for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "posts: 自分の投稿だけ消せる"
  on public.posts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- --- likes：だれでも読める（いいね数を出すため）／自分のいいねだけ追加・取り消し ---
create policy "likes: だれでも読める"
  on public.likes for select
  to anon, authenticated
  using (true);

create policy "likes: 自分のいいねだけ付けられる"
  on public.likes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "likes: 自分のいいねだけ取り消せる"
  on public.likes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- --- reports：ログイン中の人が追加だけできる（読むのは Supabase の管理画面から） ---
create policy "reports: 自分の名前で通報だけできる"
  on public.reports for insert
  to authenticated
  with check ((select auth.uid()) = user_id);


-- ============================================================================
-- 5. 画像の置き場所（Storage）と権限（Issue #6）
-- ============================================================================
-- post-images：投稿の画像／avatars：アイコン。だれでも見られる（公開）。
-- 置けるのは JPEG・PNG・WebP の 5MB まで（画面のチェックと同じ）。
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('post-images', 'post-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']::text[]),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']::text[])
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- この2つのバケットの古い権限（画面で作ったもの）を、いったん全部消してから作り直す
do $$
declare
  target record;
begin
  for target in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and (coalesce(qual, '') || coalesce(with_check, '')) ~ '(post-images|avatars)'
  loop
    execute format('drop policy %I on storage.objects', target.policyname);
  end loop;
end $$;

-- だれでも画像を見られる
drop policy if exists "Public can read images" on storage.objects;
create policy "Public can read images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id in ('post-images', 'avatars'));

-- 画像を置けるのは、ログイン中の人が「自分のユーザーID のフォルダ」にだけ
--   例）post-images/<自分のユーザーID>/xxxx.webp
drop policy if exists "Users can upload images to own folder" on storage.objects;
create policy "Users can upload images to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('post-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- 画像を消せるのも、自分のフォルダの画像だけ（投稿の削除・保存の失敗・アカウント削除で使う）
drop policy if exists "Users can delete own post images" on storage.objects;
drop policy if exists "Users can delete own images" on storage.objects;
create policy "Users can delete own images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('post-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );


-- ============================================================================
-- 6. アカウント削除（Issue #43）
-- ============================================================================
-- ブラウザからは Supabase Auth のユーザーを直接消せない（消すには service_role key が要るが、
-- それをブラウザに置くと全データを操作されてしまう）。
-- そこで「ログイン中の本人だけ」を消す関数を DB の中に用意し、設定ページから
--   await supabaseClient.rpc("delete_my_account");
-- で呼ぶ。消すのは auth.uid()（呼んだ本人）だけなので、他人のアカウントは消せない。
-- 画像ファイルは SQL からは消せないので、呼ぶ前に設定ページが Storage から消しておく。
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'ログインしていません';
  end if;
  -- 自分のいいね・通報・投稿（ほかの人がその投稿に付けたいいね・通報も一緒に消える）・プロフィール
  delete from public.likes where user_id = me;
  delete from public.reports where user_id = me;
  delete from public.posts where user_id = me;
  delete from public.profiles where id = me;
  -- 最後に、ログインに使うユーザーそのもの
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
