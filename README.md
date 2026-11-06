# まもるーと（通学路危険地点共有システム）

近畿大学情報学部 社会情報学実習2、チーム1f（與倉貫・吉村亮介・神前結仁・井上朔冶）の開発リポジトリ。

尼崎市を中心とした通学路の危険地点・ヒヤリハットを投稿し、地図上で共有するWebアプリ。

## 仕様

**[`要件定義書.md`](./要件定義書.md) が最優先の仕様書。** 作る機能・画面・データ・デザイン・完成条件はすべてここに書いてある。書いていない機能は追加しない。仕様を変えるときは、先に要件定義書を更新してから実装する。

## 技術スタック

HTML / CSS / JavaScript（フレームワーク・npm・ビルドなし）/ Supabase（PostgreSQL・Auth・Storage）/ Leaflet + OpenStreetMap

Supabase と Leaflet は CDN から `<script>` タグで読み込む。詳細は要件定義書「18. 技術要件」を参照。開発コストは原則0円（無料プランの範囲内）。

## 開発を始める

1. リポジトリを手元にコピーする

   ```bash
   git clone https://github.com/sakuya714/school-route-safety.git
   cd school-route-safety
   ```

2. VS Code でフォルダを開き、拡張機能「Live Server」を入れる
3. `index.html` を右クリック →「Open with Live Server」でブラウザが開く（保存すると自動で再読み込みされる）

Live Server を使わない場合は、フォルダで `python3 -m http.server 8000` を実行して http://localhost:8000 を開く。
`index.html` をダブルクリックして開く（`file://`）と、ログイン情報の保存がうまく動かないことがあるので使わない。

Supabase につなぐには `js/config.js` に URL と Publishable key を入れる（空のままでも画面は確認できる）。

## フォルダ構成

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
  style.css       色・ナビなど全ページ共通の見た目
  pages/          ページ専用の見た目（必要なときだけ。例：post-new.css）
js/
  pages/          ページ専用の動き（例：post-new.js）
  config.js       Supabase の接続先（URL と Publishable key）
  supabase.js     Supabase への接続と、ログイン状態を調べる関数
  danger.js       危険度（高・中・低）の表示名と色
  theme.js        テーマ（ライト／ダーク）とPCサイドバーの開閉を覚えておく（<head> で読み込む）
  nav.js          全ページ共通のナビ（スマホの上部バー・下部ナビ、PCの左サイドバー）
```

### 新しいページで使える共通の道具

どのページでも、HTMLの末尾で共通ファイルを読み込んでいる（順番を変えない）。そのあとに自分のページの `<script>` を書けば、次の道具がそのまま使える。

| 名前 | 何ができるか | 例 |
|---|---|---|
| `supabaseClient` | DB・ログイン・画像の操作 | `await supabaseClient.from("posts").select("*")` |
| `getCurrentUser()` | ログイン中のユーザーを取り出す（未ログインなら `null`） | `const user = await getCurrentUser();` |
| `logout()` | ログアウトしてメインマップに戻る | `<button onclick="logout()">ログアウト</button>` |
| `requireLogin()` | 未ログインなら `login.html` に移動させる | ログインが必要なページの最後で `requireLogin();` |
| `DANGER_LEVELS` | 危険度の表示名と色 | `DANGER_LEVELS.high.color` → `"#E85B5B"` |
| `setTheme()` | テーマを切り替える（ナビのボタンが使っている） | `setTheme("dark")` |
| CSS の色 | 要件定義書 16.2 の色。ライト／ダークで自動で切り替わる | `color: var(--color-text);` |

ナビは `js/nav.js` が自動で差し込む。`<body data-page="map">` のように書くと、そのボタンが選択状態になる（`map` / `post` / `mypage`）。

## ページを作るときのルール

1. **自分の担当ページのHTML（例：`post-new.html`）を書く。** 仮の `<div class="placeholder">` は消して中身に置き換える。末尾の共通 `<script>` 5行と `<head>` はそのまま残す
2. **そのページだけで使うJSは `js/pages/ページ名.js`、CSSは `css/pages/ページ名.css` に書く**（例：`js/pages/post-new.js`）。フォルダはもうあるので、中にファイルを作るだけ（それぞれの README に早見表あり）。CSS は必要なときだけでいい。読み込みは、共通の `<script>` の**あと**に1行足す

   ```html
   <link rel="stylesheet" href="css/pages/post-new.css">   <!-- <head> の css/style.css の下 -->
   <script src="js/pages/post-new.js"></script>            <!-- 末尾、js/nav.js の下 -->
   ```

3. **共通のファイル（`css/style.css`・`js/` 直下）は、みんなが使っている。** 直すときはチームに一声かけてから、変更だけのPRにする
4. **2ページ以上で使う処理は、共通にする。** 例：地図の表示（マップ・投稿・投稿詳細で使う）は `js/map.js` にまとめる
5. 色は `var(--color-...)` で書く。`#ffffff` などを直接書くと、ダークモードで色が変わらなくなる

ブランチの切り方・PRの出し方などの運用ルールは [`CONTRIBUTING.md`](./CONTRIBUTING.md) を参照。

## AI開発支援ツールを使うとき

Claude Code / ChatGPT / Gemini などに作業させるときは、まず `要件定義書.md` を読ませる。守らせるルールは要件定義書「23. AI開発支援ツールへの指示」にまとまっている。
