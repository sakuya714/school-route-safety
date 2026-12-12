// 投稿一覧で使う、投稿1件分の共通カード（Issue #24）。
//   例）container.append(createPostCard(post));
// post は posts テーブルの1行（id・title・danger_level・image_url・created_at を使う）。
// from に "liked" を渡すと、投稿詳細ページに「いいねした投稿」から来たことを伝える（編集・削除を出さない）。
// 投稿者が入力した文字列は innerHTML ではなく textContent で表示する。
function createPostCard(post, from) {
  const link = document.createElement("a");
  link.className = "post-card";
  link.href = `post.html?id=${encodeURIComponent(post.id)}${from ? `&from=${from}` : ""}`;
  link.setAttribute("aria-label", `${post.title || "投稿"}の詳細を開く`);

  if (post.image_url) {
    const image = document.createElement("img");
    image.className = "post-card-image";
    image.src = post.image_url;
    image.alt = "";
    image.loading = "lazy";
    link.append(image);
  } else {
    const placeholder = document.createElement("span");
    placeholder.className = "post-card-image post-card-image-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    link.append(placeholder);
  }

  const body = document.createElement("span");
  body.className = "post-card-body";

  const danger = document.createElement("span");
  danger.className = "post-card-level";
  const level = DANGER_LEVELS[post.danger_level];
  if (level) {
    const dot = document.createElement("span");
    dot.className = "post-card-dot";
    dot.style.backgroundColor = level.color;
    dot.setAttribute("aria-hidden", "true");
    danger.append(dot, `危険度：${level.label}`);
  } else {
    danger.textContent = "危険度：不明";
  }

  const title = document.createElement("span");
  title.className = "post-card-title";
  title.textContent = post.title || "（タイトルなし）";

  const date = document.createElement("time");
  date.className = "post-card-date";
  if (post.created_at) {
    const createdAt = new Date(post.created_at);
    if (!Number.isNaN(createdAt.getTime())) {
      date.dateTime = createdAt.toISOString();
      date.textContent = createdAt.toLocaleDateString("ja-JP");
    }
  }

  body.append(danger, title, date);
  link.append(body);
  return link;
}
