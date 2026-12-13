# まもるーと（通学路危険地点共有システム）

尼崎市の通学路で「危ない」と感じた場所を投稿し、地図で共有するWebアプリ。警察庁が公開している交通事故のデータを同じ地図に重ねて、投稿された場所と実際に事故が起きた場所を見比べられる。

**アプリを開く：https://sakuya714.github.io/school-route-safety/**

近畿大学情報学部の授業「社会情報学実習2」で、4人のチーム（1f）が作った。

<p>
  <img src="images/readme-pc.png" alt="PCのマップ。危険度の色のピンと、事故の場所を示す紫の点が出ている" height="360">
  <img src="images/readme-phone.png" alt="スマホのマップ（ダークモード）" height="360">
</p>

**できること**

- 危険な場所を、写真・説明・危険度（高・中・低）をつけて投稿する。投稿したあとの編集・削除もできる
- みんなの投稿を地図で見る。見るだけならログインはいらない
- 2025年に尼崎市で起きた人身事故 1,117件の場所を、地図に重ねて見る
- 役に立った投稿に「いいね」をつける。おかしな投稿は通報する
- スマホとPC、ライトモードとダークモードのどれでも使える

**使っている技術**：HTML / CSS / JavaScript、Supabase（ログイン・DB・画像）、Leaflet・MapLibre・OpenFreeMap（地図）

Webアプリを作るのが初めてのメンバーもいるので、あえてできるだけシンプルな技術にした。フレームワークもビルドも使わず、全員がコードを読んで説明できることを優先している。

デモ用の投稿は開発チームが作ったもの。写真を撮った人とライセンスは [`docs/写真の出典.md`](./docs/写真の出典.md) にある。

---

ここから下は開発するメンバー向けの説明。

**読むのはこの README と [`docs/要件定義書.md`](./docs/要件定義書.md) の2つだけでいい。**
やり方はこの README、何を作るか（機能・画面・データ・デザイン・完成条件）は要件定義書に書いてある。
食い違ったら要件定義書が正しい。書いていない機能は追加せず、変えたいときは先にチームで話して要件定義書を直す。

## 目次

1. [最初にやること](#1-最初にやること)
2. [作業の流れ](#2-作業の流れ)
3. [Issueの見かた](#3-issueの見かた)
4. [フォルダ構成](#4-フォルダ構成)
5. [ページの作り方](#5-ページの作り方)
6. [使える共通の道具](#6-使える共通の道具)
7. [コミット・PR・レビュー](#7-コミットprレビュー)
8. [やってはいけないこと](#8-やってはいけないこと)
9. [AIに手伝ってもらうとき](#9-aiに手伝ってもらうとき)

---

## 1. 最初にやること

技術は **HTML / CSS / JavaScript だけ**（npm・ビルドなし）。ログイン・DB・画像は Supabase、地図は Leaflet・MapLibre・OpenFreeMap（中身は OpenStreetMap のデータ）を `<script>` タグで読み込んで使う。開発コストは0円。

1. リポジトリを手元にコピーする

   ```bash
   git clone https://github.com/sakuya714/school-route-safety.git
   cd school-route-safety
   ```

2. VS Code でフォルダを開き、拡張機能「Live Server」を入れる
3. `index.html` を右クリック →「Open with Live Server」でブラウザが開く（保存すると自動で再読み込みされる）

- Live Server を使わない場合は、フォルダで `python3 -m http.server 8000` を実行して http://localhost:8000 を開く
- 画面が古いまま（前の仮ページが出る・ボタンを押しても反応しない）ときは、ブラウザが古いファイルを覚えている。`Cmd + Shift + R`（Windows は `Ctrl + Shift + R`）で読み直す
- `index.html` をダブルクリックして開く（`file://`）と、ログイン情報の保存がうまく動かないことがあるので使わない
- スマホ表示は、Chrome で `⌘ + ⌥ + I`（Windows は `F12`）→ 左上のスマホのアイコンで確認できる
- Supabase につなぐには `js/config.js` に URL と Publishable key を入れる（空のままでも画面は確認できる）

## 2. 作業の流れ

1. 自分の担当 Issue を選ぶ（[3. Issueの見かた](#3-issueの見かた)）
2. ブランチを切る
3. 作る
4. ブラウザで確認する（スマホ幅とPC幅の両方。開発者ツールのコンソールにエラーが出ていないかも見る）
5. PR を出して、誰かに見てもらってからマージする（[7. コミット・PR・レビュー](#7-コミットprレビュー)）

```bash
git checkout main
git pull                                # 作業前に必ず最新にする
git checkout -b feature/post-form       # ブランチを切る（名前は下を参照）
# ……作業……
git add .
git commit -m "投稿フォームの見た目を作成"
git push origin feature/post-form       # このあと GitHub で PR を作る
```

ブランチ名：新機能は `feature/内容`、不具合修正は `fix/内容`、ドキュメント・設定は `chore/内容`。**1ブランチ＝1 Issue** にして、関係ない変更を混ぜない。

## 3. Issueの見かた

作業は全部 Issue になっている（[Issue一覧](https://github.com/sakuya714/school-route-safety/issues)）。自分の担当は Assignees が自分のもの。

| ラベル | 意味 |
|---|---|
| `分野：〜` | DB・ログイン・地図・投稿・マイページ・設定・共通・発表 |
| `大きさ：小`／`大きさ：中` | 半日〜1日／1〜2日 |
| `優先度：高`／`中`／`低` | 11月中／12月前半／できれば |
| `依存：#番号` | その Issue が先に終わっていないと始められない。**依存先が閉じてもラベルは自動で外れない**ので、依存先が閉じていれば始めてOK |

- 本文の「完了条件」を全部満たしたら PR を出す
- 本文の「触るファイル」にほかの人と同じファイルがあるときは、先に一声かける
- 新しくやることが出てきたら Issue を立てる（「New issue」→テンプレートを選ぶ）

## 4. フォルダ構成

```text
index.html        メインマップ
login.html        ログイン
signup.html       新規登録
post-new.html     投稿
post.html         投稿詳細（post.html?id=投稿ID）
post-edit.html    投稿編集（post-edit.html?id=投稿ID）
mypage.html       マイページ
settings.html     設定
css/
  style.css       全ページ共通の見た目（色・ナビ）
  pages/          ページ専用の見た目（必要なときだけ）
js/
  config.js       Supabase の接続先（URL と Publishable key）
  supabase.js     Supabase への接続・ログイン状態の確認・ログアウト
  danger.js       危険度（高・中・低）の表示名と色
  map.js          地図を出す・危険度のピンを立てる（Leaflet。下に敷く地図は OpenFreeMap）
  map-style.js    地図の見た目（道路や川の色、名前を出すもの。ライト／ダーク）
  post-detail.js  投稿1件の詳細の表示（マップのカード・投稿詳細・マイページで使う）
  post-view.js    投稿1件をまるごと出す（詳細・いいね・通報・編集・削除・場所の地図。投稿詳細・マイページで使う）
  post-card.js    投稿一覧の1件分のカード（マイページで使う）
  post-image.js   投稿の画像の選択・チェック・保存・削除（投稿・投稿編集・投稿詳細・マイページで使う）
  like.js         いいねボタン（マップのカード・投稿詳細・マイページで使う）
  report.js       通報ボタン（マップのカード・投稿詳細・マイページで使う）
  theme.js        ライト／ダークと、PCサイドバーの開閉を覚えておく
  nav.js          全ページ共通のナビ（スマホの上部バー・下部ナビ、PCの左サイドバー）
  pages/          ページ専用の動き
data/
  accidents-amagasaki-2025.json  尼崎市の事故データ（警察庁のデータを加工。下の「事故データ」）
images/
  logo.svg        ロゴ（ブラウザのタブのアイコンにも使う）
  readme-〇〇.png  この README の画面の写真
supabase/
  schema.sql      DB のテーブル・権限（RLS）・画像の置き場所（Supabase の SQL Editor で流す）
  seed.sql        デモ用の投稿30件
docs/
  要件定義書.md   何を作るか
  画面遷移図.md   ページのつながりの図
  デモ台本.md     発表で見せる順番と、前日にやること
  写真の出典.md   デモ用の投稿の写真を撮った人・ライセンス
```

### 事故データ（`data/accidents-amagasaki-2025.json`）

マップに最初から出ている紫の点（「事故データを表示」を押すと消える）。警察庁の[交通事故統計情報のオープンデータ](https://www.npa.go.jp/publications/statistics/koutsuu/opendata/index_opendata.html)（2025年の本票）を加工して作った。2025年に尼崎市で起きた人身事故 1,117件（物損事故は含まない）。

- **作り方**：都道府県コード `63`・市区町村コード `202` の行だけを抜き出し、緯度経度（世界測地系の度分秒）を小数の度に直した。件数は減らしていない
- **残した項目**：場所・発生した月と時・事故類型・事故内容だけ。当事者の年齢など、地図に使わない項目は入れていない
- **使うときの決まり**（[警察庁の利用規約](https://www.npa.go.jp/rules/index.html)・[PDL1.0](https://www.digital.go.jp/resources/open_data/public_data_license_v1.0)）
  - 点を出している画面に、出典と、だれが加工したかを必ず出す（マップでは地図の右下のクレジット）。発表スライドに画面や件数をのせるときも同じ
  - 国や警察庁が作ったもの・認めたもののように見せない。警察庁のロゴも使わない
  - データの中身（場所や件数）を書きかえない

## 5. ページの作り方

1. **担当ページのHTML（例：`post-new.html`）を書く。** 仮の `<div class="placeholder">` を消して中身に置き換える。`<head>` と末尾の共通 `<script>` はそのまま残す
2. **そのページだけの動きは `js/pages/`、見た目は `css/pages/` に、ページと同じ名前のファイルで作る**（CSS は必要なときだけ）

   | ページ | 動き | 見た目 |
   |---|---|---|
   | `index.html` | `js/pages/index.js` | `css/pages/index.css` |
   | `login.html` | `js/pages/login.js` | `css/pages/login.css` |
   | `signup.html` | `js/pages/signup.js` | `css/pages/signup.css` |
   | `post-new.html` | `js/pages/post-new.js` | `css/pages/post-new.css` |
   | `post.html` | `js/pages/post.js` | `css/pages/post.css` |
   | `post-edit.html` | `js/pages/post-edit.js` | `css/pages/post-edit.css` |
   | `mypage.html` | `js/pages/mypage.js` | `css/pages/mypage.css` |
   | `settings.html` | `js/pages/settings.js` | `css/pages/settings.css` |

   作ったら、HTMLに1行ずつ足す。

   ```html
   <link rel="stylesheet" href="css/pages/post-new.css">   <!-- <head> の css/style.css の下 -->
   <script src="js/pages/post-new.js"></script>            <!-- 末尾の js/nav.js の下 -->
   ```

3. **共通のファイル（`css/style.css`・`js/` 直下）はみんなが使っている。** 直すときはチームに一声かけて、その変更だけの PR にする
4. **2ページ以上で使う処理は共通にする。** 例：地図の表示（マップ・投稿・投稿詳細で使う）は `js/map.js`
5. **色は `var(--color-text)` のように書く。** `#ffffff` などを直接書くと、ダークモードで色が変わらなくなる
6. **ユーザーが書いた文字（タイトル・本文・表示名）は `textContent` で入れる。** `innerHTML` に直接入れると、悪意のある文字列でページを壊される
7. **地図を使うページ（マップ・投稿・投稿編集・投稿詳細・マイページ）だけ、Leaflet・MapLibre と `js/map-style.js`・`js/map.js` を読み込む。** 地図を動かす・ピンを立てるのは Leaflet、下に敷く地図を描くのは MapLibre。地図のデータは OpenFreeMap から届き、登録・キーは不要（右下のクレジット表示が利用の条件なので消さない）。OpenFreeMap が使えないときは、自動で OpenStreetMap の画像の地図に替わる

   ```html
   <!-- <head> の css/style.css の上 -->
   <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css">
   <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.css">

   <!-- 末尾の js/nav.js の下（js/pages/〇〇.js より上） -->
   <script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"></script>
   <script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.js"></script>
   <script src="https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js"></script>
   <script src="js/map-style.js"></script>
   <script src="js/map.js"></script>
   ```

   地図を入れたい場所に `<div id="map" class="map"></div>` を置き、ページのJSで `createMap("map")` を呼ぶ。高さはふだん 360px なので、変えたいときは `css/pages/` で上書きする
8. **投稿の詳細を出すページ（マップ・投稿詳細・マイページ）は、`js/post-detail.js` も読み込む。** `createPostDetail(post, 表示名)` で、マップのカードと同じ見た目の詳細が作れる

   ```html
   <!-- 末尾の js/nav.js の下（js/pages/〇〇.js より上） -->
   <script src="js/post-detail.js"></script>
   ```

## 6. 使える共通の道具

共通ファイルを読み込んだあとなら、どのページでもそのまま使える。

| 名前 | 何ができるか | 例 |
|---|---|---|
| `supabaseClient` | DB・ログイン・画像の操作 | `await supabaseClient.from("posts").select("*")` |
| `getCurrentUser()` | ログイン中のユーザー（未ログインなら `null`） | `const user = await getCurrentUser();` |
| `requireLogin()` | 未ログインなら `login.html` に移動させる | ログインが必要なページの最後で `requireLogin();` |
| `logout()` | ログアウトしてメインマップに戻る | `<button onclick="logout()">ログアウト</button>` |
| `getNextPage()` | ログイン・新規登録のあとに戻るページ（`?next=` を見る。よそのサイトは無視して `index.html`） | `location.href = getNextPage();` |
| `getAuthErrorMessage()` | ログイン・登録などのエラーを日本語の文にする | `message.textContent = getAuthErrorMessage(error);` |
| `DANGER_LEVELS` | 危険度の表示名と色 | `DANGER_LEVELS.high.color` → `"#E85B5B"` |
| `createMap()` | 尼崎市が中心の地図を出す（`js/map.js`。5章の7） | `const map = createMap("map");`／場所を指定 `createMap("map", { center: [34.73, 135.41], zoom: 16 })` |
| `addDangerPin()` | 危険度の色の丸いピンを立てる | `addDangerPin(map, 34.7334, 135.4065, "high");` |
| `addLocateButton()` | 地図の右下に「現在地」ボタンを付ける（押したときだけ位置を取る。保存はしない） | `addLocateButton(map);` |
| `showMapMessage()` | 地図の上に案内を出す（6秒で消える。`true` を付けると消えない） | `showMapMessage(map, "読み込めませんでした。", true);` |
| `createPostDetail()` | 投稿1件の詳細（写真・危険度・タイトル・投稿者・投稿日・本文）を作る（`js/post-detail.js`）。中の `.post-detail-actions` に危険度の札が入っていて、いいね・通報のボタンもここに入れると、同じ形で横に並ぶ | `box.append(createPostDetail(post, "表示名"));` |
| `loadAuthorName()` | 投稿者の表示名を profiles から取る（`js/post-detail.js`。取れなかったら `null`） | `const name = await loadAuthorName(post.user_id);` |
| `createPostView()` | `createPostDetail()` に、いいね・通報と、自分の投稿なら編集・削除まで付けて作る（`js/post-view.js`）。`canEdit: false` で編集・削除を出さない | `box.append(await createPostView(post, { onDeleted, onError }));` |
| `showPostLocation()` | 投稿の場所の小さい地図を出す（`js/post-view.js`。HTML に `#post-location` と `#post-map` を置いておく） | `showPostLocation(post);` |
| `createLikeButton()` | いいねボタン（数つき。押すと付ける／外す）を作る（`js/like.js`。見た目は `css/pages/like.css`） | `actions.append(await createLikeButton(post.id));` |
| `createReportButton()` | 通報ボタン（押すと理由を選ぶ画面が出る）を作る（`js/report.js`。見た目は `css/pages/report.css`） | `actions.append(await createReportButton(post.id));` |
| `createPostCard()` | 投稿一覧の1件分のカード（押すと投稿詳細へ）を作る（`js/post-card.js`） | `list.append(createPostCard(post));`／いいねした投稿なら `createPostCard(post, "liked")` |
| `setupPostImagePicker()` | 画像を選ぶ欄を動かす（形式・5MB のチェックとプレビュー。`js/post-image.js`）。`.file` に選んだ画像が入る | `const picker = setupPostImagePicker("post-image");` |
| `uploadPostImage()`／`removePostImage()` | 投稿の画像を Storage に上げる（`{ path, url }` が返る）／消す（`js/post-image.js`） | `const uploaded = await uploadPostImage(picker.file, user.id);` |
| `setTheme()` | ライト／ダークを切り替える | `setTheme("dark")` |
| CSS の色 | 要件定義書 16章の色（ライト／ダークで自動で変わる） | `color: var(--color-text);` |

ナビは `js/nav.js` が自動で差し込む。`<body data-page="map">` と書くと、そのボタンが選択状態になる（`map`／`post`／`mypage`）。

## 7. コミット・PR・レビュー

- **コミットメッセージ**：日本語でOK。何をしたかが一言でわかるように（○ `投稿フォームを追加` × `update`・`修正` だけ）
- **PR**：push したら GitHub で「Compare & pull request」→ テンプレートのチェックを埋める → 説明に `Closes #Issue番号` と書く（マージすると Issue が自動で閉じる）→ チームに「PR出したよ」と一声
- **レビュー・マージ**：誰か1人が見てOKならマージしてよい。大きい変更・自信のない変更は必ず見てもらう
- **公開中のアプリへの反映**：`main` にマージすると、1〜2分で公開中のアプリも自動で新しくなる。マージする前に動作を確かめる
- **コンフリクト（衝突）**：焦らず、チームで画面を見ながら一緒に直す。迷ったらみんなで聞き合おう

## 8. やってはいけないこと

- `main` への直接 push（設定ではブロックされないので、各自で守る）
- service_role key / secret key のコミット（`js/config.js` に書く Publishable key は公開用なのでOK）
- Issue と関係ない大きな変更
- 要件定義書にない機能の追加・勝手な仕様変更
- 事故データの出典・地図のクレジット（OpenFreeMap・OpenMapTiles・OpenStreetMap）を消すこと（利用の条件）

## 9. AIに手伝ってもらうとき

ChatGPT・Claude・Gemini などに聞くときは、**要件定義書の「23. AI開発支援ツールへの指示」と、作業に関係する章（例：FR-04）を一緒に貼る**。何も渡さないと、Next.js を勧めてきたり、要件にない機能を足したりしがち。
