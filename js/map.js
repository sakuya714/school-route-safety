// 地図を出す・危険度のピンを立てる共通の道具（Leaflet + OpenStreetMap）。
// マップ・投稿（場所を選ぶ）・投稿詳細の3ページで使う。
// （要件定義書「FR-05 地図表示」「18. 技術要件」）
//
// 使う前に、そのページのHTMLで Leaflet を読み込んでおく（書き方は README「5. ページの作り方」）。
//
//   例）const map = createMap("map");                       // 尼崎市が中心の地図
//       const map = createMap("map", { center: [34.73, 135.41], zoom: 16 });  // 場所と拡大率を指定
//       addDangerPin(map, 34.7334, 135.4065, "high");       // 赤いピンを立てる

// 最初に映す場所：尼崎市役所のあたり（[緯度, 経度]）と、市全体が入る拡大率
const AMAGASAKI_CENTER = [34.7334, 135.4065];
const DEFAULT_ZOOM = 13;

// 地図を出す。elementId は地図を入れる <div> の id。
// 戻り値の map を addDangerPin などに渡して使う。
function createMap(elementId, options = {}) {
  const map = L.map(elementId).setView(
    options.center || AMAGASAKI_CENTER,
    options.zoom || DEFAULT_ZOOM
  );

  // 地図の画像（OpenStreetMap）。登録・キーは不要。クレジット表示が利用の条件なので消さないこと
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
  }).addTo(map);

  // PCのサイドバーを開け閉めして枠の大きさが変わったら、地図を描き直す
  // （これが無いと、広げた部分が灰色のまま残る）
  new ResizeObserver(() => map.invalidateSize()).observe(
    document.getElementById(elementId)
  );

  return map;
}

// 危険度の色の丸いピンを立てる。level は "high" / "medium" / "low"。
// 色は js/danger.js の DANGER_LEVELS から取る。戻り値のピンに .bindPopup() などを付けられる。
function addDangerPin(map, latitude, longitude, level) {
  const danger = DANGER_LEVELS[level];
  if (!danger) {
    console.warn(`危険度 "${level}" はありません（high / medium / low のどれか）`);
    return null;
  }

  return L.circleMarker([latitude, longitude], {
    radius: 9,
    color: "#ffffff", // ふち（地図の上で目立たせる）
    weight: 2,
    fillColor: danger.color,
    fillOpacity: 0.95,
  }).addTo(map);
}
