// メインマップ（index.html）の動き。
// 尼崎市が中心の地図を出す。投稿のピンは Issue #14 で追加する。
// （要件定義書「9.3 メインマップ」「FR-05 地図表示」）

const map = createMap("map");

// 右下の「現在地」ボタン（Issue #42）
addLocateButton(map);
