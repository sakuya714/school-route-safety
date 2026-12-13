// 地図を出す・危険度のピンを立てる共通の道具。
// 地図を動かす・ピンを立てるのは Leaflet、下に敷く地図は OpenFreeMap（中身は OpenStreetMap のデータ）を MapLibre で描く。
// 地図の色や出すものは js/map-style.js。
// マップ・投稿（場所を選ぶ）・投稿詳細の3ページで使う。
// （要件定義書「FR-05 地図表示」「18. 技術要件」）
//
// 使う前に、そのページのHTMLで Leaflet・MapLibre・js/map-style.js を読み込んでおく（書き方は README「5. ページの作り方」）。
//
//   例）const map = createMap("map");                       // 尼崎市が中心の地図
//       const map = createMap("map", { center: [34.73, 135.41], zoom: 16 });  // 場所と拡大率を指定
//       addDangerPin(map, 34.7334, 135.4065, "high");       // 赤いピンを立てる

// 最初に映す場所：尼崎市役所のあたり（[緯度, 経度]）と、市全体が入る拡大率
const AMAGASAKI_CENTER = [34.7334, 135.4065];
const DEFAULT_ZOOM = 13;

// トラックパッドの指の動き・マウスのホイールで拡大縮小する。
// Leaflet の標準は、軽くなでただけで2〜3段階変わる（指を離したあとに続く動きにも反応する）。
// そこで、1回の動きでまず1段階だけ変え、次の段階へは続けて大きく動かしたときだけ進める
const WHEEL_PAUSE = 200; // これだけ間があいたら、次の動きとして数え直す（ミリ秒）
const WHEEL_INTERVAL = 300; // 続けて変えるときに、最低限あける時間（ミリ秒）
const SCROLL_STEP = { first: 15, next: 600 }; // 2本指で上下・ホイール：1段階に必要な動きの量
const PINCH_STEP = { first: 12, next: 70 }; // つまむ・広げる：届く値が小さいので別にする

const StepWheelZoom = L.Handler.extend({
  addHooks() {
    L.DomEvent.on(this._map.getContainer(), "wheel", this._onWheel, this);
  },

  removeHooks() {
    L.DomEvent.off(this._map.getContainer(), "wheel", this._onWheel, this);
  },

  _onWheel(event) {
    L.DomEvent.stop(event); // ページのスクロールや、ブラウザの拡大をさせない
    if (!event.deltaY) return;

    const now = Date.now();
    const direction = event.deltaY < 0 ? 1 : -1; // 1 なら拡大、-1 なら縮小
    if (direction !== this._direction || now - this._lastEventAt > WHEEL_PAUSE) {
      this._direction = direction;
      this._amount = 0;
      this._isFirst = true;
    }
    this._lastEventAt = now;
    // 行の単位で届くブラウザもあるので、ピクセルにそろえる
    this._amount += Math.abs(event.deltaY) * (event.deltaMode === 1 ? 20 : 1);

    // つまむ動きは、ブラウザが ctrl キーつきのホイールとして知らせてくる
    const step = event.ctrlKey ? PINCH_STEP : SCROLL_STEP;
    if (this._amount < (this._isFirst ? step.first : step.next)) return;
    if (now - (this._zoomedAt || 0) < WHEEL_INTERVAL) return;

    this._amount = 0;
    this._isFirst = false;
    this._zoomedAt = now;
    // カーソルのある場所を動かさずに拡大縮小する
    this._map.setZoomAround(
      this._map.mouseEventToContainerPoint(event),
      this._map.getZoom() + direction
    );
  },
});

// 下に敷く地図のクレジット。登録・キーは不要だが、表示するのが利用の条件なので消さないこと
const OSM_LINK =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const OPENFREEMAP_CREDIT =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
  '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">&copy; OpenMapTiles</a> ' +
  `Data from ${OSM_LINK}`;
const MAP_LOAD_LIMIT = 10000; // これだけ待っても地図が出なければ、予備の地図にする（ミリ秒）

// 下に敷く地図を出す。OpenFreeMap が使えないときは、OpenStreetMap の画像の地図に替える
function addBaseMap(map) {
  if (!canDrawVectorMap()) {
    addImageMap(map);
    return;
  }

  const layer = L.maplibreGL({
    style: getMapStyle(document.documentElement.dataset.theme),
    attributionControl: { customAttribution: OPENFREEMAP_CREDIT },
  }).addTo(map);
  const drawing = layer.getMaplibreMap();

  // ライト／ダークを切り替えたら、その色で描き直す
  const repaint = () => drawing.setStyle(getMapStyle(document.documentElement.dataset.theme));
  document.addEventListener("themechange", repaint);

  // 最初の地図が出るまでに失敗したら、予備の地図に替える
  let isSettled = false;
  const useImageMap = () => {
    if (isSettled) return;
    isSettled = true;
    clearTimeout(timer);
    console.warn("OpenFreeMap を読み込めないので、OpenStreetMap の地図を使います");
    document.removeEventListener("themechange", repaint);
    layer.remove();
    addImageMap(map);
  };
  const timer = setTimeout(useImageMap, MAP_LOAD_LIMIT);
  drawing.on("error", (event) => {
    // 文字やアイコンだけの失敗なら、地図は見えるのでそのまま使う。
    // MapLibre の処理の途中で消すとエラーになるので、終わってから替える
    if (event.sourceId) setTimeout(useImageMap);
  });
  drawing.once("load", () => {
    if (isSettled) return;
    isSettled = true;
    clearTimeout(timer);
  });
}

// MapLibre が読み込めていて、ブラウザがそれで描けるか（WebGL という描画の仕組みを使う）
function canDrawVectorMap() {
  if (typeof maplibregl === "undefined" || !L.maplibreGL) return false;
  const canvas = document.createElement("canvas");
  return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
}

// 予備の地図（OpenStreetMap が作った画像）。色は変えられないので、ダークでは css/style.css で反転させる
function addImageMap(map) {
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: `&copy; ${OSM_LINK} contributors`,
  }).addTo(map);
}

// 地図を出す。elementId は地図を入れる <div> の id。
// 戻り値の map を addDangerPin などに渡して使う。
function createMap(elementId, options = {}) {
  // 指・ホイールでの拡大縮小は、上の StepWheelZoom に入れ替える
  const map = L.map(elementId, { scrollWheelZoom: false, maxZoom: 19 }).setView(
    options.center || AMAGASAKI_CENTER,
    options.zoom || DEFAULT_ZOOM
  );
  map.scrollWheelZoom = new StepWheelZoom(map);
  map.scrollWheelZoom.enable();

  // 左に付く「Leaflet」の文字は任意なので省き、必要なクレジットがスマホの幅に収まるようにする
  map.attributionControl.setPrefix(false);
  addBaseMap(map);

  // PCのサイドバーを開け閉めして枠の大きさが変わったら、地図を描き直す
  // （これが無いと、広げた部分が灰色のまま残る）
  new ResizeObserver(() => map.invalidateSize()).observe(
    document.getElementById(elementId)
  );

  return map;
}

// 危険度の色の丸いピンを立てる。level は "high" / "medium" / "low"。
// map には地図のほか、ピンをまとめるグループ（L.layerGroup）も渡せる。
// 色は js/danger.js の DANGER_LEVELS から取る。戻り値のピンに .bindPopup() などを付けられる。
function addDangerPin(map, latitude, longitude, level) {
  const danger = DANGER_LEVELS[level];
  if (!danger) {
    console.warn(`危険度 "${level}" はありません（high / medium / low のどれか）`);
    return null;
  }

  return L.circleMarker([latitude, longitude], {
    radius: 11,
    className: "map-pin", // ふちの色は css/style.css（ライトは白、ダークは黒）
    weight: 2.5,
    fillColor: danger.color,
    fillOpacity: 1,
    bubblingMouseEvents: false, // ピンを押しても「地図を押した」ことにしない
  }).addTo(map);
}

// 「現在地」ボタンを地図の右下に付ける。押したときだけ位置を1回取り、そこへ移動して青い印を出す。
// 位置はどこにも保存しない（常に取り続けることもしない）。要件定義書「6.1」「13.3 原則収集しない情報」
//   例）addLocateButton(map);
function addLocateButton(map) {
  let locationMarker = null; // 現在地の青い印（2回目以降は動かすだけ）

  const LocateControl = L.Control.extend({
    options: { position: "bottomright" },

    onAdd() {
      const box = L.DomUtil.create("div", "map-locate");
      const button = L.DomUtil.create("button", "map-locate-button", box);
      button.type = "button";
      button.title = "押すと、いまいる場所に地図が移動します";
      // アイコン（照準）＋「現在地」の文字。文字があると、押すと何が起きるかがすぐわかる
      button.innerHTML =
        '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/></svg>' +
        '<span class="map-locate-label">現在地</span>';

      // ボタンを押しても地図がクリック・ドラッグされたことにしない
      L.DomEvent.disableClickPropagation(box);
      L.DomEvent.on(button, "click", () => locate(button));
      return box;
    },
  });

  function locate(button) {
    if (!navigator.geolocation) {
      showMapMessage(map, "このブラウザは現在地の取得に対応していません。");
      return;
    }

    // 取得中は文字を変えて、もう一度押せないようにする
    const label = button.querySelector(".map-locate-label");
    button.disabled = true;
    label.textContent = "取得中…";
    const done = () => {
      button.disabled = false;
      label.textContent = "現在地";
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        done();
        const here = [position.coords.latitude, position.coords.longitude];
        map.setView(here, 16);

        if (locationMarker) {
          locationMarker.setLatLng(here);
        } else {
          // 色はアクセントの水色（危険度の赤・黄・緑とまぎれないようにする）
          const color = getComputedStyle(document.documentElement)
            .getPropertyValue("--color-primary")
            .trim();
          locationMarker = L.circleMarker(here, {
            radius: 8,
            color: "#ffffff", // 点やピンにまぎれず見つけやすいよう、ダークでも白いふちにする
            weight: 3,
            fillColor: color,
            fillOpacity: 1,
          })
            .bindTooltip("現在地")
            .addTo(map);
        }
      },
      (error) => {
        done();
        showMapMessage(map, LOCATE_ERROR_MESSAGES[error.code] || LOCATE_ERROR_MESSAGES[2]);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }

  map.addControl(new LocateControl());
}

// 現在地が取れなかったときの案内（error.code ごと）
const LOCATE_ERROR_MESSAGES = {
  1: "位置情報の利用が許可されていません。ブラウザの設定で、このサイトの位置情報を「許可」にしてください。",
  2: "現在地を取得できませんでした。場所を変えて、もう一度お試しください。",
  3: "現在地の取得に時間がかかっています。もう一度お試しください。",
};

// 地図の上に案内を出す（alert は使わない）。ふだんは6秒で消える。
// stay を true にすると消えない（読み込みの失敗など、気づいてほしいとき）
//   例）showMapMessage(map, "投稿を読み込めませんでした。");
//       showMapMessage(map, "投稿を読み込めませんでした。", true);
function showMapMessage(map, text, stay = false) {
  const container = map.getContainer();
  let message = container.querySelector(".map-message");
  if (!message) {
    message = document.createElement("div");
    message.className = "map-message";
    message.setAttribute("role", "status"); // 読み上げソフトにも伝える
    container.appendChild(message);
  }
  message.textContent = text;
  message.hidden = false;

  clearTimeout(message.hideTimer);
  if (!stay) {
    message.hideTimer = setTimeout(() => {
      message.hidden = true;
    }, 6000);
  }
}
