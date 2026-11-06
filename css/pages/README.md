# css/pages/

そのページだけで使う見た目（CSS）を置くフォルダ。**必要なときだけ**作ればよく、全体の色・ナビは `css/style.css` にもうある。ファイル名はページと同じにする（例：`post-new.html` → `post-new.css`）。

作ったら、そのページのHTMLの `<head>` の中、`css/style.css` の**下**に1行足す。

```html
<link rel="stylesheet" href="css/pages/post-new.css">
```

色は `var(--color-text)` のように `css/style.css` の変数で書く。`#ffffff` などを直接書くと、ダークモードで色が変わらなくなる。
