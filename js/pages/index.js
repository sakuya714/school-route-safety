// メインマップ（index.html）の動き。
// 尼崎市が中心の地図を出し、DBの投稿を危険度の色のピンで表示する。
// （要件定義書「9.3 メインマップ」「FR-05 地図表示」）

const map = createMap("map");

// 右下の「現在地」ボタン（Issue #42）
addLocateButton(map);

// --- 投稿のピン（Issue #14） ---

const pinGroups = {};
Object.keys(DANGER_LEVELS).forEach((level) => {
  pinGroups[level] = L.layerGroup().addTo(map);
});

async function loadPosts() {
  if (!supabaseClient) {
    showMapMessage(map, "DBにつながっていないため、投稿を表示できません（js/config.js が空です）。");
    return;
  }

  const { data: posts, error } = await supabaseClient
    .from("posts")
    .select("id, user_id, title, description, danger_level, latitude, longitude, image_url, created_at");

  if (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showMapMessage(map, "投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。", true);
    return;
  }

  showPosts(posts);
}

function showPosts(posts) {
  posts.forEach((post) => {
    const pin = addDangerPin(pinGroups[post.danger_level], post.latitude, post.longitude, post.danger_level);
    if (pin) pin.on("click", () => openPostPanel(post, pin));
  });
}

// --- 投稿の詳細カード（Issue #16） ---
const postPanel = document.getElementById("post-panel");
const postPanelContent = document.getElementById("post-panel-content");
let selectedPin = null;
let panelOpenedAt = 0;

async function renderPostPanel(post, authorName) {
  const detail = createPostDetail(post, authorName);
  detail.querySelector(".post-detail-actions").append(await createLikeButton(post.id));
  postPanelContent.replaceChildren(detail);
}

async function openPostPanel(post, pin) {
  selectPin(pin);
  await renderPostPanel(post, null);
  postPanel.hidden = false;
  panelOpenedAt = Date.now();
  postPanelContent.scrollTop = 0;
  movePinIntoView(pin);

  const authorName = await loadAuthorName(post.user_id);
  if (authorName && selectedPin === pin) {
    await renderPostPanel(post, authorName);
  }
}

function closePostPanel() {
  postPanel.hidden = true;
  selectPin(null);
}

function selectPin(pin) {
  if (selectedPin) selectedPin.setRadius(9);
  selectedPin = pin;
  if (pin) {
    pin.setRadius(13);
    pin.bringToFront();
  }
}

function movePinIntoView(pin) {
  const size = map.getSize();
  const isPhone = window.matchMedia("(max-width: 767px)").matches;
  const target = isPhone
    ? L.point(size.x / 2, size.y * 0.25)
    : L.point((size.x - postPanel.offsetWidth) / 2, size.y / 2);
  const now = map.latLngToContainerPoint(pin.getLatLng());
  map.panBy(now.subtract(target));
}

document.getElementById("post-panel-close").addEventListener("click", closePostPanel);
map.on("click", () => {
  if (Date.now() - panelOpenedAt > 400) closePostPanel();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closePostPanel();
});

// 危険度の凡例と絞り込み（Issue #15・#41）
function addLegend() {
  const Legend = L.Control.extend({
    options: { position: "bottomleft" },
    onAdd() {
      const box = L.DomUtil.create("div", "map-legend");
      box.title = "色の丸を押すと、その危険度のピンを出す・隠すを切り替えます";
      const heading = L.DomUtil.create("span", "map-legend-title", box);
      heading.textContent = "危険度";

      Object.entries(DANGER_LEVELS).forEach(([key, level]) => {
        const item = L.DomUtil.create("label", "map-legend-item", box);
        const checkbox = L.DomUtil.create("input", "map-legend-check", item);
        checkbox.type = "checkbox";
        checkbox.checked = true;
        checkbox.style.setProperty("--level-color", level.color);
        checkbox.setAttribute("aria-label", `危険度「${level.label}」のピンを表示する`);
        checkbox.addEventListener("change", () => toggleDangerLevel(key, checkbox.checked));

        const name = L.DomUtil.create("span", "", item);
        name.textContent = level.label;
      });

      L.DomEvent.disableClickPropagation(box);
      return box;
    },
  });
  map.addControl(new Legend());
}

function toggleDangerLevel(level, show) {
  if (show) {
    map.addLayer(pinGroups[level]);
  } else {
    if (selectedPin && pinGroups[level].hasLayer(selectedPin)) closePostPanel();
    map.removeLayer(pinGroups[level]);
  }
}

addLegend();
loadPosts();
