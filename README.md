# school-route-safety｜通学路危険地点共有システム

**Connected Blueprints for Safer School Routes**

近畿大学情報学部知能システムコース 社会情報学実習2、チーム1f（與倉貫・吉村亮介・神前結仁・井上朔冶）の開発リポジトリ。

## このアプリについて

尼崎市を対象に、通学路の危険地点（ヒヤリハット）を保護者・学校・地域住民で共有し、学校の安全指導や通学路の見直しに活用するWebアプリ。

- 危険地点・ヒヤリハット投稿（保護者・地域住民など）
- 学校向け安全管理機能（危険地点の一覧確認、指導用資料のPDF/CSV出力）
- 危険地点の可視化（事故データ・投稿から算出した危険度を地図上に高中低で色分け表示）

詳細は前期末発表資料参照。

## 技術スタック（提案・要チーム確認）

授業なので費用がかからない構成を選んでいる。ここはまだ仮決めなので、チームで話して変えたければ変えてOK。

| 用途 | 候補 | 理由 |
|---|---|---|
| フロントエンド | Next.js (React) | 無料でVercelにそのままデプロイできる。チュートリアルが豊富 |
| スタイリング | Tailwind CSS | クラス名だけで書けて初心者でも扱いやすい |
| 地図 | Leaflet + OpenStreetMap | 完全無料。Google Mapsはキー発行・従量課金の設定が要るので避けた |
| DB・認証 | Supabase（無料枠） | Postgres＋認証がセットで使える。管理画面でテーブルをGUIで確認できる |
| ホスティング | Vercel（無料枠） | GitHubと連携すればpushするだけで自動デプロイされる |

## 開発を始める（Gitに初めて触る人向け）

（このセクションはコードを書き始めたら実際のコマンドに差し替える）

1. リポジトリをclone：
   ```bash
   git clone https://github.com/sakuya714/school-route-safety.git
   cd school-route-safety
   ```
2. 作業前に必ずブランチを切る：
   ```bash
   git checkout -b feature/自分の作業内容
   # 例: git checkout -b feature/map-page
   ```
3. 変更したら：
   ```bash
   git add .
   git commit -m "変更内容を一言で"
   git push origin feature/自分の作業内容
   ```
4. GitHub上でPull Request（PR）を作成する
5. レビューOKなら`main`にマージ

**`main`ブランチには直接pushできない設定にしてある。** 必ずブランチを切ってPR経由でマージする。詳しい運用ルールは[`CONTRIBUTING.md`](./CONTRIBUTING.md)を参照。

## 困ったら

Gitのエラー・操作がわからない等は遠慮なく聞いて大丈夫。何回同じこと聞いてもOK。
