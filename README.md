# まもるーと（通学路危険地点共有システム）

近畿大学情報学部 社会情報学実習2、チーム1f（與倉貫・吉村亮介・神前結仁・井上朔冶）の開発リポジトリ。

尼崎市を中心に、通学路の危険地点やヒヤリハット情報を投稿・共有し、地図上で確認できるWebアプリ.


## 仕様

**[`要件定義書.md`](./要件定義書.md) が最優先の仕様書。** 作る機能・画面・データ・デザイン・完成条件はすべてここに書いてある。書いていない機能は追加しない。仕様を変えるときは、先に要件定義書を更新してから実装する。

## 技術スタック

Next.js / TypeScript / Tailwind CSS / Supabase（PostgreSQL・Auth・Storage）/ Leaflet + OpenStreetMap

詳細は要件定義書「18. 技術要件」を参照。開発コストは原則0円（無料プランの範囲内）。

## 開発を始める

（Next.jsのセットアップ後、実際のコマンドに差し替える）

```bash
git clone https://github.com/sakuya714/school-route-safety.git
cd school-route-safety
```

ブランチの切り方・PRの出し方などの運用ルールは [`CONTRIBUTING.md`](./CONTRIBUTING.md) を参照。

## AI開発支援ツールを使うとき

Claude Code / ChatGPT / Gemini などに作業させるときは、まず `要件定義書.md` を読ませる。守らせるルールは要件定義書「23. AI開発支援ツールへの指示」にまとまっている。
