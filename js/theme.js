// テーマ（ライト／ダーク）と、PCのサイドバーを開いているかどうかを、この端末に覚えておく。
// <head> の中で読み込むので、画面が描かれる前に色とサイドバーの状態が決まる（チラつき防止）。

// --- 端末に保存する・読み出す（保存できない環境でも止まらないようにする） ---
function loadSetting(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    // 保存できなくても画面は動かす
  }
}

// --- テーマ ---
// 保存してあればそれを使う。無ければスマホ・PC本体の設定（ダークモードかどうか）に合わせる。
function getTheme() {
  const saved = loadSetting("theme");
  if (saved === "light" || saved === "dark") {
    return saved;
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// <html data-theme="dark"> のように付けると、css/style.css がダーク用の色に切り替える
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  saveSetting("theme", theme);
  showSelectedThemeButton();
  document.dispatchEvent(new Event("themechange")); // CSSだけでは色が変わらないもの（事故データの点）に知らせる
}

// テーマ切替ボタン（<button data-theme-set="light"> など）の、いま選ばれている方を濃くする
function showSelectedThemeButton() {
  document.querySelectorAll("[data-theme-set]").forEach((button) => {
    const selected = button.dataset.themeSet === document.documentElement.dataset.theme;
    button.setAttribute("aria-pressed", String(selected));
  });
}

document.documentElement.dataset.theme = getTheme();

// --- PCのサイドバー ---
// 前回広げていたなら、最初から広げた状態にする
if (loadSetting("sidebar-open") === "1") {
  document.documentElement.classList.add("sidebar-open");
}
