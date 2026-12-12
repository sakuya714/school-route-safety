// 危険度（high / medium / low）の表示名と色。
// 地図のマーカー・投稿詳細・マイページなど、どこで使うときもここから取る。
// （要件定義書「FR-05 地図表示」「16.2 推奨カラー」）
//
//   例）DANGER_LEVELS.high.label → "高"
//       DANGER_LEVELS.high.color → "#E85B5B"

const DANGER_LEVELS = {
  high: { label: "高", color: "#E85B5B" },
  medium: { label: "中", color: "#F4B942" },
  low: { label: "低", color: "#5BAE72" },
};

// 場所を選ぶピンの色（投稿・投稿編集で使う）。危険度がまだ選ばれていないときは灰色
function getPinColor(dangerLevel) {
  const level = DANGER_LEVELS[dangerLevel];
  return level ? level.color : "#9AA3AD";
}
