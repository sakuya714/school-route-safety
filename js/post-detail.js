// 投稿1件の詳細（写真・危険度・タイトル・投稿者・投稿日・本文）を表示する部品。
// マップのカード（index.html）と投稿詳細ページ（post.html）の両方で使う。
// （要件定義書「9.3 メインマップ」「9.5 投稿詳細」「FR-06 投稿詳細」）
//
//   例）const detail = createPostDetail(post, "やまだ");
//       document.getElementById("detail").append(detail);
//
// post は posts テーブルの1行（title・description・danger_level・image_url・created_at を使う）。
// authorName は投稿者の表示名（profiles.display_name）。わからないときは null でよい。
//
// いいね（#30）・通報（#32）のボタンは、戻り値の中の .post-detail-actions に入れる。
//   例）detail.querySelector(".post-detail-actions").append(likeButton);
//
// 投稿者の表示名は loadAuthorName(post.user_id) で取れる（取れなかったら null）。
//   例）const name = await loadAuthorName(post.user_id);

function createPostDetail(post, authorName) {
  const article = document.createElement("article");
  article.className = "post-detail";

  // 写真（あるときだけ）
  if (post.image_url) {
    const image = document.createElement("img");
    image.className = "post-detail-image";
    image.src = post.image_url;
    image.alt = "投稿の写真";
    article.append(image);
  }

  const body = document.createElement("div");
  body.className = "post-detail-body";

  // 危険度（色の丸＋「危険度：高」）
  const level = DANGER_LEVELS[post.danger_level];
  const danger = document.createElement("p");
  danger.className = "post-detail-level";
  if (level) {
    const dot = document.createElement("span");
    dot.className = "post-detail-dot";
    dot.style.background = level.color;
    danger.append(dot, `危険度：${level.label}`);
  }

  // ユーザーが書いた文字（タイトル・表示名・本文）は textContent で入れる。
  // innerHTML に入れると、悪意のある文字列でページを壊されるため
  const title = document.createElement("h2");
  title.className = "post-detail-title";
  title.textContent = post.title;

  const meta = document.createElement("p");
  meta.className = "post-detail-meta";
  meta.textContent = `${authorName || "投稿者不明"}・${formatDate(post.created_at)}`;

  const text = document.createElement("p");
  text.className = "post-detail-text";
  text.textContent = post.description;

  // いいね・通報のボタンを入れる場所（#30・#32 で中身を入れる）
  const actions = document.createElement("div");
  actions.className = "post-detail-actions";

  body.append(danger, title, meta, text, actions);
  article.append(body);
  return article;
}

// 日時を「2026/11/13」の形にする。日時が無いときは空にする
function formatDate(value) {
  if (!value) {
    return "";
  }
  return new Date(value).toLocaleDateString("ja-JP");
}

// 投稿者の表示名を profiles テーブルから取る。取れなかったら null
async function loadAuthorName(userId) {
  if (!supabaseClient || !userId) {
    return null;
  }
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) {
    return null;
  }
  return data.display_name;
}
