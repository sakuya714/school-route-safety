// メインマップ（index.html）の動き。
// 尼崎市が中心の地図を出し、DBの投稿を危険度の色のピンで表示する。
// （要件定義書「9.3 メインマップ」「FR-05 地図表示」）

const map = createMap("map");

// 右下の「現在地」ボタン（Issue #42）
addLocateButton(map);

// --- 投稿のピン（Issue #14） ---

// ピンを危険度ごとのグループに分けて地図にのせる。
// 凡例のチェックを外すと、そのグループごと地図から外す（Issue #41）
const pinGroups = {};
Object.keys(DANGER_LEVELS).forEach((level) => {
  pinGroups[level] = L.layerGroup().addTo(map);
});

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
    const pin = addDangerPin(
      pinGroups[post.danger_level],
      post.latitude,
      post.longitude,
      post.danger_level
    );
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

// --- 危険度の凡例と絞り込み（Issue #15・#41） ---

// 地図の左下に「危険度 ●高 ●中 ●低」を出す。色だけだと意味がわからないので、どの色が何かを示す。
// 色の丸はチェックボックスになっていて、押すとその危険度のピンを出す・隠すを切り替える
function addLegend() {
  const Legend = L.Control.extend({
    options: { position: "bottomleft" },

    onAdd() {
      const box = L.DomUtil.create("div", "map-legend");
      box.title = "色の丸を押すと、その危険度のピンを出す・隠すを切り替えます";
      const heading = L.DomUtil.create("span", "map-legend-title", box);
      heading.textContent = "危険度";

      // 高・中・低の順に、チェックボックス（色の丸）と名前を並べる（色と名前は js/danger.js から取る）
      Object.entries(DANGER_LEVELS).forEach(([key, level]) => {
        const item = L.DomUtil.create("label", "map-legend-item", box);

        const checkbox = L.DomUtil.create("input", "map-legend-check", item);
        checkbox.type = "checkbox";
        checkbox.checked = true;
        checkbox.style.setProperty("--level-color", level.color);
        checkbox.setAttribute("aria-label", `危険度「${level.label}」のピンを表示する`);
        checkbox.addEventListener("change", () => {
          toggleDangerLevel(key, checkbox.checked);
        });

        const name = L.DomUtil.create("span", "", item);
        name.textContent = level.label;
      });

      // 凡例を押しても、地図がクリック・ドラッグされたことにしない
      L.DomEvent.disableClickPropagation(box);
      return box;
    },
  });

  map.addControl(new Legend());
}

// 危険度ごとに、ピンを地図に出す（show = true）・隠す（false）
function toggleDangerLevel(level, show) {
  if (show) {
    map.addLayer(pinGroups[level]);
  } else {
    map.removeLayer(pinGroups[level]);
  }
}

addLegend();
loadPosts();
