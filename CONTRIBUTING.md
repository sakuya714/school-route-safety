# 開発ルール（CONTRIBUTING）

このプロジェクトはGitHubを初めて使うメンバーがいる前提でルールを決めている。迷ったら遠慮なくチームで聞き合おう。

仕様は [`要件定義書.md`](./要件定義書.md) が最優先。ここに書いてあるのは、その「19. 開発ルール」を具体的な手順にしたもの。

## 作業の流れ

1. Issueを作る（または既存のIssueを自分にアサインする）
2. ブランチを切る
3. 実装する
4. ブラウザで動作確認をする（UIを変えたらスマホとPCの両方の幅で見る。開発者ツールのコンソールにエラーが出ていないかも見る）
5. Pull Request（PR）を出す
6. レビューしてもらう
7. `main` にマージする

## ブランチ

`main` は常に動く状態を保つ。**`main` への直接pushは禁止**（リポジトリの設定ではブロックされないので、各自で守る）。

- 新機能：`feature/内容`（例：`feature/post-form`、`feature/map`、`feature/auth`）
- 不具合修正：`fix/内容`（例：`fix/map-marker`）
- ドキュメント・設定変更：`chore/内容`

1ブランチ＝1つのIssueにする。Issueと関係ない変更を混ぜない。

```bash
git checkout main
git pull
git checkout -b feature/自分の作業内容
# 作業後
git add .
git commit -m "変更内容を一言で"
git push origin feature/自分の作業内容
```

## コミットメッセージ

日本語でOK。「何をしたか」が一言でわかればいい。

- 良い例：`危険地点投稿フォームを追加`、`地図のマーカー色が反映されないバグを修正`
- 避けたい例：`update`、`修正`、`WIP` だけ

## Pull Request（PR）

1. ブランチをpushしたら、GitHub上で「Compare & pull request」を押す
2. テンプレートのチェック項目（要件定義書「24. Definition of Done」）を埋める
3. チームに「PR出したよ」と一声かける

## レビュー・マージ

- 誰か1人が見てOKと言えばマージしてOK
- 大きい変更・自信のない変更は、マージ前に必ず誰かに見てもらう
- コンフリクト（衝突）が起きたら、焦らずチームで画面を見ながら一緒に直す

## 禁止

- `main` への直接push
- service_role key / secret key など秘密情報のコミット（`js/config.js` に書く Publishable key は公開用なのでOK）
- Issueと無関係な大規模変更
- 要件定義書にない機能の追加・独断での仕様変更（変えたいときは、先にチームで話して要件定義書を更新する）
