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

// 投稿1件ずつ、緯度・経度の場所に危険度の色のピンを立てる。
// ピンを押すと、タイトル・危険度と「詳細を見る」が出る（Issue #16）
function showPosts(posts) {
  posts.forEach((post) => {
    const pin = addDangerPin(map, post.latitude, post.longitude, post.danger_level);
    if (pin) {
      pin.bindPopup(createPostPopup(post));
    }
  });
}

// ピンを押したときに出す中身を作る。
// タイトルはユーザーが書いた文字なので、innerHTML ではなく textContent で入れる（悪意のある文字列でページを壊されないように）
function createPostPopup(post) {
  const level = DANGER_LEVELS[post.danger_level];

  const box = document.createElement("div");
  box.className = "post-popup";

  // 危険度（色の丸＋「危険度：高」）
  const danger = document.createElement("p");
  danger.className = "post-popup-level";
  const dot = document.createElement("span");
  dot.className = "post-popup-dot";
  dot.style.background = level.color;
  danger.append(dot, `危険度：${level.label}`);

  // タイトル
  const title = document.createElement("p");
  title.className = "post-popup-title";
  title.textContent = post.title;

  // 詳細ページへのリンク（post.html?id=投稿ID）
  const link = document.createElement("a");
  link.className = "post-popup-link";
  link.href = `post.html?id=${encodeURIComponent(post.id)}`;
  link.textContent = "詳細を見る";

  box.append(danger, title, link);
  return box;
}

// --- 危険度の凡例（Issue #15） ---

// 地図の左下に「危険度 ●高 ●中 ●低」を出す。色だけだと意味がわからないので、どの色が何かを示す
function addLegend() {
  const Legend = L.Control.extend({
    options: { position: "bottomleft" },

    onAdd() {
      const box = L.DomUtil.create("div", "map-legend");
      const heading = L.DomUtil.create("span", "map-legend-title", box);
      heading.textContent = "危険度";

      // 高・中・低の順に、色の丸と名前を並べる（色と名前は js/danger.js から取る）
      Object.values(DANGER_LEVELS).forEach((level) => {
        const item = L.DomUtil.create("span", "map-legend-item", box);
        const dot = L.DomUtil.create("span", "map-legend-dot", item);
        dot.style.background = level.color;
        const name = L.DomUtil.create("span", "", item);
        name.textContent = level.label;
      });

      return box;
    },
  });

  map.addControl(new Legend());
}

addLegend();
loadPosts();
