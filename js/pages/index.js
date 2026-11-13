// メインマップ（index.html）の動き。
// 尼崎市が中心の地図を出し、DBの投稿を危険度の色のピンで表示する。
// （要件定義書「9.3 メインマップ」「FR-05 地図表示」）

const map = createMap("map");

// 右下の「現在地」ボタン（Issue #42）
addLocateButton(map);

// --- 投稿のピン（Issue #14） ---

// DB（posts テーブル）から投稿を全件読み込んで、ピンを立てる。
// 未ログインでもマップは見られる（要件定義書 8.1）ので、ログインのチェックはしない。
async function loadPosts() {
  if (!supabaseClient) {
    showMapMessage(map, "DBにつながっていないため、投稿を表示できません（js/config.js が空です）。");
    return;
  }

  const { data: posts, error } = await supabaseClient
    .from("posts")
    .select("id, title, danger_level, latitude, longitude");

  if (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showMapMessage(map, "投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。", true);
    return;
  }

  showPosts(posts);
}

// 投稿1件ずつ、緯度・経度の場所に危険度の色のピンを立てる
function showPosts(posts) {
  posts.forEach((post) => {
    addDangerPin(map, post.latitude, post.longitude, post.danger_level);
  });
}

loadPosts();
