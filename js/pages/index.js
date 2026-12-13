// メインマップ（index.html）の動き。
// 尼崎市が中心の地図を出し、DBの投稿を危険度の色のピンで表示する。
// （要件定義書「9.3 メインマップ」「FR-05 地図表示」）

const map = createMap("map");

// 拡大・縮小のボタンは右下へ（上には「みんなの投稿」の一覧を出すため）
map.zoomControl.setPosition("bottomright");

// 「現在地」ボタン（Issue #42）。あとから足したものほど左に並ぶので、拡大・縮小の左に入る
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
    .select("id, user_id, title, description, danger_level, latitude, longitude, image_url, created_at");

  if (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showMapMessage(map, "投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。", true);
    return;
  }

  showPosts(posts);
  allPosts = posts;
  renderList();
}

// 投稿1件ずつ、緯度・経度の場所に危険度の色のピンを立てる。
// ピンを押すと、投稿の詳細がカードで出る（Issue #16）
function showPosts(posts) {
  posts.forEach((post) => {
    // 危険度「高」のピンには、波紋のように広がる輪を下に重ねて目立たせる（動きは css/pages/index.css）
    if (post.danger_level === "high") {
      L.circleMarker([post.latitude, post.longitude], {
        radius: 11, // ピンと同じ大きさから広がる
        stroke: false,
        fillColor: DANGER_LEVELS.high.color,
        fillOpacity: 0.5,
        interactive: false, // 輪は押せない（押せるのは上のピンだけ）
        className: "pin-pulse",
      }).addTo(pinGroups.high);
    }

    const pin = addDangerPin(
      pinGroups[post.danger_level],
      post.latitude,
      post.longitude,
      post.danger_level
    );
    if (pin) {
      pin.on("click", () => openPostPanel(post, pin));
      pin.postId = post.id;
      pinsByPostId[post.id] = pin;
    }
  });
}

// --- 投稿の詳細カード（Issue #16） ---
// PCはピンの上にふわっと出る吹き出し（事故データの点と同じ出方）、スマホは下から出るカード
// 中身（#post-panel-content）は同じもので、入れる先だけを変える

const postPanel = document.getElementById("post-panel");
const postPanelContent = document.getElementById("post-panel-content");
const phoneWidth = window.matchMedia("(max-width: 767px)"); // スマホの幅かどうか（css と同じ境目）
let selectedPin = null; // いま選んでいるピン（少し大きくして目立たせる）
let panelOpenedAt = 0; // カードを開いた時刻（開いた直後に閉じてしまわないように使う）

// 吹き出しが右の一覧（PC）や上の件数（スマホ）、下のボタンに隠れないよう、地図を動かすときにあける幅
function getPopupPadding() {
  return isNarrowMap()
    ? { autoPanPaddingTopLeft: [12, 84], autoPanPaddingBottomRight: [12, 130] }
    : { autoPanPaddingTopLeft: [16, 16], autoPanPaddingBottomRight: [LIST_SPACE, 90] };
}

// PC用の吹き出し。閉じる操作は下でまとめて見ているので、Leaflet の分は切っておく
const postPopup = L.popup({
  className: "post-popup",
  minWidth: 320,
  maxWidth: 320,
  offset: [0, -8],
  closeOnClick: false,
  closeOnEscapeKey: false,
});

// 吹き出しが閉じたら（×ボタン・事故データの点を押したときも）、ピンと一覧の選択も外す。
// 画面幅が変わって、吹き出しから下のカードへ移すとき（isMovingPanel）は、選んだままにする
let isMovingPanel = false;
postPopup.on("remove", () => {
  if (isMovingPanel) return;
  selectPin(null);
  showSelectedInList(null);
});

// カードの中身を作る（表示は js/post-detail.js の共通部品）。
// いいねボタン（js/like.js、Issue #30）と通報ボタン（js/report.js、Issue #32）を .post-detail-actions に入れる
// いいね数の読み込みを待つあいだに別のピンが押されたら、古いカードで上書きしない
async function renderPostPanel(post, authorName, pin) {
  const detail = createPostDetail(post, authorName);
  const actions = detail.querySelector(".post-detail-actions");
  actions.append(await createLikeButton(post.id));
  actions.append(await createReportButton(post.id));
  if (selectedPin !== pin) return;
  postPanelContent.replaceChildren(detail);
}

async function openPostPanel(post, pin) {
  closePostPanel(); // 前の投稿を開いていたら閉じる
  selectPin(pin);
  showSelectedInList(post.id);
  // 中身を入れ替える
  await renderPostPanel(post, null, pin);
  if (selectedPin !== pin) return; // 読み込みのあいだに、別のピンが押された・閉じられた
  panelOpenedAt = Date.now();
  showPostPanel(pin);
  postPanelContent.scrollTop = 0;

  // 投稿者の表示名は profiles テーブルから取る（取れなくてもカードは出す）
  const authorName = await loadAuthorName(post.user_id);
  if (authorName && selectedPin === pin) {
    await renderPostPanel(post, authorName, pin);
    if (postPopup.isOpen()) postPopup.update(); // 高さが変わっても、ピンの上にそろえる
  }
}

// 用意した中身を、いまの画面幅に合う形（PCは吹き出し、スマホは下のカード）で出す
function showPostPanel(pin) {
  // 地図がせまいときは、カードと重ならないよう一覧をたたむ
  if (isNarrowMap()) {
    setListOpen(false);
  }

  if (isPhone()) {
    isMovingPanel = true;
    postPopup.remove();
    isMovingPanel = false;
    postPanel.append(postPanelContent);
    postPanel.hidden = false;
    movePinIntoView(pin);
  } else {
    postPanel.hidden = true;
    fitPopupToMap();
    postPopup.setLatLng(pin.getLatLng()).setContent(postPanelContent).openOn(map);
  }
}

// 吹き出しの高さの上限と、まわりにあける幅を、いまの地図の大きさに合わせる
function fitPopupToMap() {
  Object.assign(postPopup.options, getPopupPadding());
  postPopup.options.maxHeight = Math.max(map.getSize().y - 190, 160); // 長い投稿は中でスクロールする
}

// カードを開いたまま画面幅が変わって、スマホ⇄PCが切り替わったら、その幅に合う形で出し直す
phoneWidth.addEventListener("change", () => {
  setListOpen(!isPhone());
  if (isPostPanelOpen()) {
    map.invalidateSize({ animate: false });
    showPostPanel(selectedPin);
  }
});

// PCで地図の大きさが変わったら、吹き出しが一覧やボタンに隠れない位置へ動かす（変わり終わってから1回だけ）
let resizeTimer = null;
map.on("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!postPopup.isOpen()) return;
    if (isNarrowMap()) setListOpen(false);
    fitPopupToMap();
    postPopup.update();
  }, 200);
});

function isPostPanelOpen() {
  return !postPanel.hidden || postPopup.isOpen();
}

function closePostPanel() {
  postPanel.hidden = true;
  postPopup.remove();
  selectPin(null);
  showSelectedInList(null);
}

// 選んだピンを大きくする。前に選んでいたピンは元の大きさに戻す
function selectPin(pin) {
  if (selectedPin) {
    selectedPin.setRadius(9);
  }
  selectedPin = pin;
  if (pin) {
    pin.setRadius(13);
    pin.bringToFront();
  }
}

// スマホ：下から出るカードに隠れないよう、ピンが画面の上のほうに来るまで地図を動かす
function movePinIntoView(pin) {
  const size = map.getSize();
  const target = L.point(size.x / 2, size.y * 0.25);
  const now = map.latLngToContainerPoint(pin.getLatLng());
  map.panBy(now.subtract(target));
}

// 閉じる：×ボタン・地図の何もないところを押す・Esc キー
document.getElementById("post-panel-close").addEventListener("click", closePostPanel);
// ピンをダブルクリック（2回タップ）すると、2回目は地図を押したことになるので、開いて0.4秒以内は閉じない
map.on("click", () => {
  if (Date.now() - panelOpenedAt > 400) {
    closePostPanel();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closePostPanel();
  }
});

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
    // いまカードを開いている投稿を隠すときは、カードも閉じる
    if (selectedPin && pinGroups[level].hasLayer(selectedPin)) {
      closePostPanel();
    }
    map.removeLayer(pinGroups[level]);
  }
  // 一覧も、地図に出ている危険度の投稿だけにする
  renderList();
}

// --- 「みんなの投稿」の一覧（地図の右上。スマホは上） ---
// 件数（全部で何件・高中低それぞれ何件）と、新しい順の投稿を並べる。
// 押すとその場所へ地図が動いて、ピンを押したときと同じカードが出る

let allPosts = []; // 読み込んだ投稿（全件）
const pinsByPostId = {}; // 投稿の id → その投稿のピン
const mapList = document.getElementById("map-list");
const listToggle = document.getElementById("map-list-toggle");
const listItems = document.getElementById("map-list-items");

const LIST_SPACE = 352; // PCで一覧が右に占める幅（一覧 320px ＋ 両側のすき間 16px ずつ）

function isPhone() {
  return phoneWidth.matches;
}

// 一覧と吹き出しを横に並べられないくらい、地図がせまいか（スマホと、PCで窓を細くしたとき）
function isNarrowMap() {
  return map.getSize().x < 720;
}

function renderList() {
  // 件数（凡例で隠した危険度も数える）
  document.getElementById("map-list-summary").textContent = `${allPosts.length}件`;
  const counts = document.getElementById("map-list-counts");
  counts.replaceChildren();
  Object.entries(DANGER_LEVELS).forEach(([key, level]) => {
    const count = allPosts.filter((post) => post.danger_level === key).length;
    const chip = document.createElement("span");
    chip.className = "map-list-count";
    chip.style.setProperty("--level-color", level.color);
    chip.innerHTML = `<span class="map-list-dot"></span>${level.label}<b>${count}</b>`;
    counts.append(chip);
  });

  // 地図に出している危険度の投稿だけを、新しい順に並べる
  const shown = allPosts
    .filter((post) => map.hasLayer(pinGroups[post.danger_level]))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  listItems.replaceChildren();
  if (shown.length === 0) {
    const empty = document.createElement("li");
    empty.className = "map-list-empty";
    empty.innerHTML = allPosts.length === 0
      ? '<p>まだ投稿がありません。<br>気になる場所を最初に投稿してみましょう。</p><a href="post-new.html" class="map-list-post">投稿する</a>'
      : "<p>表示する危険度が選ばれていません。<br>左下の色の丸を押すと表示されます。</p>";
    listItems.append(empty);
    return;
  }

  shown.forEach((post, index) => {
    const level = DANGER_LEVELS[post.danger_level];
    const item = document.createElement("li");
    // 上から順に少しずつ遅らせて出す
    item.style.animationDelay = `${Math.min(index, 10) * 30}ms`;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-list-item";
    button.dataset.postId = post.id;
    button.style.setProperty("--level-color", level.color);

    // ユーザーが書いた文字（タイトル・本文）は textContent で入れる
    const top = document.createElement("span");
    top.className = "map-list-item-top";
    const dot = document.createElement("span");
    dot.className = "map-list-dot";
    const title = document.createElement("span");
    title.className = "map-list-item-title";
    title.textContent = post.title;
    const date = document.createElement("span");
    date.className = "map-list-item-date";
    date.textContent = formatRelativeDate(post.created_at);
    top.append(dot, title, date);

    const text = document.createElement("span");
    text.className = "map-list-item-text";
    text.textContent = post.description;

    button.append(top, text);
    button.addEventListener("click", () => {
      const pin = pinsByPostId[post.id];
      if (!pin) return;
      // 遠くの投稿でも見えるよう、ある程度まで拡大してから開く
      showAtVisibleCenter(pin.getLatLng(), Math.max(map.getZoom(), 15));
      openPostPanel(post, pin);
    });

    item.append(button);
    listItems.append(item);
  });

  showSelectedInList(selectedPin ? selectedPin.postId : null);
}

// いまカードを開いている投稿を、一覧でも色を付けて示す
function showSelectedInList(postId) {
  listItems.querySelectorAll(".map-list-item").forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.postId === postId);
  });
}

// 一覧を開く（open = true）・たたむ（false）。見出しの部分を押すと切り替わる
function setListOpen(open) {
  mapList.classList.toggle("is-collapsed", !open);
  listToggle.setAttribute("aria-expanded", String(open));
}

listToggle.addEventListener("click", () => {
  setListOpen(mapList.classList.contains("is-collapsed"));
});
// スマホは最初はたたんでおく（地図を広く見せる）
setListOpen(!isPhone());

// その場所が、一覧に隠れていない部分の真ん中に来るように地図を動かす（PCは一覧の幅の半分だけずらす）
function showAtVisibleCenter(latLng, zoom) {
  map.setView(latLng, zoom, { animate: false });
  if (!isNarrowMap()) {
    map.panBy([LIST_SPACE / 2, 0], { animate: false });
  }
}

// 最初の画面は、見えている部分いっぱいに尼崎市の街なかを出す。
// 見えている幅がせまいときは、同じだけ拡大すると市の一部しか入らないので、1段階小さくする
const FIRST_CENTER = [34.7373, 135.4143];
const visibleWidth = map.getSize().x - (isNarrowMap() ? 0 : LIST_SPACE);
showAtVisibleCenter(FIRST_CENTER, visibleWidth < 600 ? DEFAULT_ZOOM : DEFAULT_ZOOM + 1);

// --- 警察庁の事故データ（Issue #40、FR-14） ---
// 尼崎市で2025年に起きた人身事故の場所を、小さい紫の点で重ねる。最初は出さず、ボタンを押したときだけ出す。
// データは data/accidents-amagasaki-2025.json（作り方と使うときの決まりは README「事故データ」）。
// 利用の条件なので、点を出しているあいだは出典と「加工して作成」を必ず一緒に出す。消さないこと

const ACCIDENT_FILE = "data/accidents-amagasaki-2025.json";

// 投稿のピンより下に描く（ピンが隠れたり、押せなくなったりしないようにする）
map.createPane("accidents").style.zIndex = 350;
const accidentRenderer = L.canvas({ pane: "accidents", tolerance: 4 }); // 点が多いので、まとめて描ける canvas を使う
let accidentLayer = null; // 読み込んだ点（2回目からは読み直さない）

function addAccidentToggle() {
  const AccidentControl = L.Control.extend({
    options: { position: "bottomleft" },

    onAdd() {
      const box = L.DomUtil.create("div", "map-accident");

      // 出典（点を出しているあいだだけ見せる）
      const note = L.DomUtil.create("div", "map-accident-note", box);
      note.hidden = true;

      const label = L.DomUtil.create("label", "map-accident-toggle", box);
      const checkbox = L.DomUtil.create("input", "map-accident-check", label);
      checkbox.type = "checkbox";
      const name = L.DomUtil.create("span", "", label);
      name.innerHTML = '事故データ<span class="map-accident-more">を表示</span>'; // スマホでは「を表示」を隠す（css/pages/index.css）

      checkbox.addEventListener("change", async () => {
        if (!checkbox.checked) {
          accidentLayer.remove();
          note.hidden = true;
          mapList.classList.remove("is-short");
          return;
        }
        checkbox.disabled = true; // 読み込みが終わるまで押せないようにする
        const loaded = accidentLayer || (await loadAccidents(note));
        checkbox.disabled = false;
        if (!loaded) {
          checkbox.checked = false;
          showMapMessage(map, "事故データを読み込めませんでした。時間をおいて、もう一度お試しください。");
          return;
        }
        note.hidden = false;
        mapList.classList.add("is-short"); // スマホで出典が一覧の後ろに隠れないよう、一覧を短くする
        accidentLayer.addTo(map);
      });

      L.DomEvent.disableClickPropagation(box);
      return box;
    },
  });

  map.addControl(new AccidentControl());
}

// 点の色。いまのテーマの色を css/style.css から取る
function getAccidentColors() {
  const style = getComputedStyle(document.documentElement);
  return {
    color: style.getPropertyValue("--color-pin-border").trim(), // ふち
    fillColor: style.getPropertyValue("--color-accident").trim(),
  };
}

// 点は canvas に描いていてCSSが届かないので、テーマを切り替えたら塗り直す
document.addEventListener("themechange", () => {
  if (accidentLayer) {
    accidentLayer.eachLayer((point) => point.setStyle(getAccidentColors()));
  }
});

// 事故データを読み込んで、点と出典を用意する。読み込めたら true
async function loadAccidents(note) {
  try {
    const response = await fetch(ACCIDENT_FILE);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();

    const points = data.accidents.map((accident) =>
      L.circleMarker([accident.lat, accident.lng], {
        renderer: accidentRenderer,
        pane: "accidents",
        radius: 4, // 投稿のピンより目立たないよう、小さくする
        weight: 1,
        fillOpacity: 1,
        ...getAccidentColors(),
        bubblingMouseEvents: false,
      }).bindPopup(
        `<b>${accident.result}事故（${accident.type}）</b><br>` +
          `${data.year}年${accident.month}月 ${accident.hour}時台<br>` +
          '<span class="map-accident-popup-note">警察庁のデータを加工。利用者の投稿ではありません</span>',
        getPopupPadding()
      )
    );

    note.innerHTML = `
      <p><b>${data.year}年に尼崎市で起きた人身事故 ${points.length.toLocaleString()}件</b><br>
      物損事故は入っていません。公開時点のデータです。</p>
      <p>出典：<a href="${data.sourceUrl}" target="_blank" rel="noopener">警察庁ウェブサイト「${data.source}」</a>、<a href="${data.licenseUrl}" target="_blank" rel="noopener">PDL1.0</a>（${data.accessed.replaceAll("-", "/")}に利用）<br>
      「${data.source}」（警察庁）を加工して、${data.processedBy}が作成</p>`;

    accidentLayer = L.layerGroup(points);
    return true;
  } catch (error) {
    console.error("事故データの読み込みに失敗しました", error);
    return false;
  }
}

addLegend();
addAccidentToggle();
loadPosts();
