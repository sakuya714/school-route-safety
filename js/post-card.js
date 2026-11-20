// 投稿一覧で使う1件分のカードを作る共通部品。
// mypage.html の「自分の投稿」「いいねした投稿」などで使用する。
//
//   const card = createPostCard(post);
//   document.getElementById("posts").append(card);
//
// post は posts テーブルの1行（id, title, danger_level, created_at, image_url）。
// タイトルなどのユーザー入力は textContent で設定し、HTMLとして解釈させない。
function createPostCard(post) {
  const card = document.createElement("a");
  card.className = "post-card";
  card.href = `post.html?id=${encodeURIComponent(post.id)}`;
  card.setAttribute("aria-label", `${post.title || "投稿"}の詳細を見る`);

  if (post.image_url) {
    const image = document.createElement("img");
    image.className = "post-card-image";
    image.src = post.image_url;
    image.alt = "";
    image.loading = "lazy";
    card.append(image);
  }

  const content = document.createElement("div");
  content.className = "post-card-content";

  const level = DANGER_LEVELS[post.danger_level];
  const danger = document.createElement("p");
  danger.className = "post-card-level";
  if (level) {
    const dot = document.createElement("span");
    dot.className = "post-card-dot";
    dot.style.backgroundColor = level.color;
    dot.setAttribute("aria-hidden", "true");
    danger.append(dot, `危険度：${level.label}`);
  } else {
    danger.textContent = "危険度：不明";
  }

  const title = document.createElement("h3");
  title.className = "post-card-title";
  title.textContent = post.title || "タイトルなし";

  const date = document.createElement("time");
  date.className = "post-card-date";
  if (post.created_at) {
    const createdAt = new Date(post.created_at);
    if (!Number.isNaN(createdAt.getTime())) {
      date.dateTime = createdAt.toISOString();
      date.textContent = createdAt.toLocaleDateString("ja-JP");
    }
  }

  content.append(danger, title, date);
  card.append(content);
  return card;
}
