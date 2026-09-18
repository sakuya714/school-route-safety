# school-route-safety｜通学路危険地点共有システム

**Connected Blueprints for Safer School Routes**

近畿大学情報学部知能システムコース 社会情報学実習2、チーム1f（與倉貫・吉村亮介・神前結仁・井上朔冶）の開発リポジトリ。

## このアプリについて

尼崎市を対象に、通学路の危険地点（ヒヤリハット）を保護者・学校・地域住民で共有し、学校の安全指導や通学路の見直しに活用するWebアプリ。

- 危険地点・ヒヤリハット投稿（保護者・地域住民など）
- 学校向け安全管理機能（危険地点の一覧確認、指導用資料のPDF/CSV出力）
- 危険地点の可視化（事故データ・投稿から算出した危険度を地図上に高中低で色分け表示）

詳細は前期末発表資料参照。

## 技術スタック

チームメンバーが調べてくれた構成をベースに決定。全員Web開発初心者なので、ビルドツール不要の素のHTML/CSS/JSを軸にしている。

| 用途 | 使うもの | 理由 |
|---|---|---|
| 画面 | HTML / CSS / JavaScript（素のまま、フレームワークなし） | ビルド設定やJSXなどの概念が要らず、初めてでもすぐ書ける |
| 地図 | Leaflet + OpenStreetMap | 完全無料・APIキー登録不要。Google Maps JavaScript APIはキー発行に請求先アカウント（クレジットカード）登録が必須なので避けた |
| データベース | Firebase Firestore | 危険地点・投稿の保存。無料枠（Sparkプラン）でカード登録不要 |
| ログイン | Firebase Authentication | 一般ユーザー・学校などの認証。無料枠でカード登録不要 |
| 写真保存 | Firebase Storage | ⚠️ 2026年2月以降、新規プロジェクトはCloud Storageの利用にBlazeプラン（従量課金プラン）への切り替え＝クレジットカード登録が必須になった（[公式FAQ](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)）。無料枠内（月5GB保存・100GB配信）に収めれば請求は¥0だが、**カード登録自体は避けられない**。写真投稿機能を使うかはチームで要相談（後回しにする／別の無料ストレージを使う案もあり） |
| 公開 | Firebase Hosting | 無料枠でカード登録不要。GitHubと連携すればpushで自動デプロイも可能 |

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
