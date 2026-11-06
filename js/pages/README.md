# js/pages/

そのページだけで使うJavaScriptを置くフォルダ。**1ページ＝1ファイル**で、ファイル名はページと同じにする。

| ページ | ここに作るファイル |
|---|---|
| `index.html` | `index.js` |
| `login.html` | `login.js` |
| `signup.html` | `signup.js` |
| `post-new.html` | `post-new.js` |
| `post.html` | `post.js` |
| `post-edit.html` | `post-edit.js` |
| `mypage.html` | `mypage.js` |
| `settings.html` | `settings.js` |

作ったら、そのページのHTMLの末尾、`js/nav.js` の**下**に1行足す。

```html
<script src="js/pages/post-new.js"></script>
```

`supabaseClient`・`getCurrentUser()`・`requireLogin()`・`logout()`・`DANGER_LEVELS` は、そのまま使える（共通の `js/` で用意してある）。
2ページ以上で使う処理は、ここではなく `js/` 直下の共通ファイルにする。
