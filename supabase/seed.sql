-- ============================================================================
-- まもるーと：デモ用のダミー投稿10件（Issue #9）
--
-- 使い方：
--   1. 先に supabase/schema.sql を流しておく
--   2. アプリの新規登録画面で、デモ用のアカウントを1つ作る（表示名は「まもるーと運営」など）
--   3. Supabase の SQL Editor でこのファイルを流す
--      → メール確認が済んだアカウントのうち、いちばん最初に登録したものの投稿として、尼崎市内に10件入る
--        （確認していないアカウントはログインできないので、デモで投稿を編集できなくなる）
--
-- もう一度流しても増えないように、同じタイトル・同じ場所の投稿がすでにあれば入れない。
-- 消したいときは、Table Editor で posts の該当行を消す。
-- ※ 場所は駅や大きな道の近くの「通学路っぽい」場所で、特定の学校や家を指してはいない。
-- ============================================================================

do $$
declare
  owner uuid;
begin
  select id into owner from auth.users where email_confirmed_at is not null order by created_at limit 1;
  if owner is null then
    raise exception 'メール確認が済んだユーザーがいません。先にアプリの新規登録画面でアカウントを作り、確認メールのリンクを押してください。';
  end if;

  insert into public.posts (user_id, title, description, danger_level, latitude, longitude, created_at)
  select owner, v.title, v.description, v.danger_level, v.latitude, v.longitude, now() - v.ago
  from (
    values
      ('飛び出し注意', '住宅街の細い道から、自転車が大通りへ急に出てきます。登校時間は子どもの列とぶつかりそうになることがあります。', 'high', 34.73652, 135.41853, interval '2 hours'),
      ('事故多発', '信号のない交差点で、車どうしの接触事故が何度も起きています。横断歩道を渡るときは左右をよく見てください。', 'high', 34.71862, 135.41779, interval '9 hours'),
      ('見通し注意', '塀と植え込みで角の先が見えません。車が来ていても気づきにくいので、角では一度止まるよう声かけをお願いします。', 'medium', 34.75302, 135.41702, interval '1 day'),
      ('車両注意', '朝の時間帯に抜け道として使う車が多く、スピードを出したまま通学路を通り抜けていきます。', 'high', 34.74183, 135.40047, interval '1 day 6 hours'),
      ('夜間注意', '街灯が少なく、塾や部活の帰りの時間はかなり暗くなります。反射材やライトがあると安心です。', 'medium', 34.76171, 135.43328, interval '2 days'),
      ('見通し注意', '駐車している車のかげから、子どもが道路に出てきやすい場所です。運転する側も注意が必要です。', 'low', 34.74801, 135.38302, interval '3 days'),
      ('車両注意', '工場へ出入りする大きなトラックが、歩道をまたいで曲がります。歩道の切れ目で立ち止まってください。', 'medium', 34.71583, 135.43402, interval '4 days'),
      ('飛び出し注意', '公園の出入口が道路に面していて、ボールを追いかけた子どもが飛び出しそうになるのを見ました。', 'low', 34.71502, 135.40301, interval '5 days'),
      ('その他', '歩道に段差とひび割れがあり、雨の日は水たまりができてすべりやすいです。', 'low', 34.71752, 135.42702, interval '6 days'),
      ('事故多発', '右折する車と横断歩道を渡る人が重なりやすい交差点です。青信号でも車が来ないか確かめてから渡ってください。', 'high', 34.71201, 135.39302, interval '8 days')
  ) as v (title, description, danger_level, latitude, longitude, ago)
  where not exists (
    select 1 from public.posts p
    where p.title = v.title and p.latitude = v.latitude and p.longitude = v.longitude
  );
end $$;
