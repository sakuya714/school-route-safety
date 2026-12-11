// 全ページ共通のナビゲーションを作って、ページに差し込む。
//   スマホ：上部バー（アプリ名・ログイン／ログアウト・テーマ切替）＋ 下部ナビ（マップ／＋投稿／マイページ）
//   PC　　：左サイドバー。ふだんは細く（≡とアイコンだけ）、≡で広げると名前と
//           ログイン／ログアウトボタン・テーマ切替（ライト／ダーク）が出て、そのぶん本文が縮む
// どちらを見せるかは css/style.css が画面幅で切り替える。
// （要件定義書「10. ナビゲーション仕様」）
//
// 各ページの <body data-page="..."> を見て、いまいるページのボタンを選択状態にする。
//   data-page="map" / "post" / "mypage"（それ以外のページは何も付けなくてよい）
//
// ※ 設定はここに入れない（マイページの中に置く）。ログアウトはマイページに加えて、
//    スマホの上部バー・PCサイドバーの一番下にも置く（要件定義書 10.1〜10.3）

// ナビに出す3項目。並び順もこのまま。
const NAV_ITEMS = [
  { page: "map", label: "マップ", href: "index.html", icon: "map" },
  { page: "post", label: "投稿", href: "post-new.html", icon: "plus" },
  { page: "mypage", label: "マイページ", href: "mypage.html", icon: "user" },
];

// アイコン（SVG）
const NAV_ICONS = {
  map: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  moon: '<svg class="icon-moon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  sun: '<svg class="icon-sun" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
};

function renderNav() {
  const currentPage = document.body.dataset.page;

  // いまいるページなら選択状態のクラスを付ける
  function activeClass(item) {
    return item.page === currentPage ? " is-active" : "";
  }

  // スマホ：上部バー（右側：ログイン／ログアウトと、テーマ切替）
  const topbar = `
    <header class="topbar">
      <a href="index.html" class="app-name"><img src="images/logo.svg" alt="" class="app-logo">まもるーと</a>
      <div class="topbar-right">
        <a href="login.html" class="login-button" hidden>ログイン</a>
        <button type="button" class="logout-button" hidden>ログアウト</button>
        <button type="button" class="theme-toggle" aria-label="ライト／ダークを切り替える">
          ${NAV_ICONS.moon}${NAV_ICONS.sun}
        </button>
      </div>
    </header>`;

  // PC：左サイドバー（.sidebar-label の付いた部分は、広げたときだけ見える）
  const sidebarLinks = NAV_ITEMS.map(
    (item) => `
      <a href="${item.href}" class="sidebar-link${activeClass(item)}" title="${item.label}">
        ${NAV_ICONS[item.icon]}<span class="sidebar-label">${item.label}</span>
      </a>`,
  ).join("");

  const sidebar = `
    <nav class="sidebar" aria-label="メニュー">
      <div class="sidebar-head">
        <button type="button" class="menu-button" aria-label="メニューを広げる" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
        <a href="index.html" class="app-name sidebar-label"><img src="images/logo.svg" alt="" class="app-logo">まもるーと</a>
      </div>
      ${sidebarLinks}
      <div class="sidebar-foot sidebar-label">
        <a href="login.html" class="login-button" hidden>ログイン</a>
        <button type="button" class="logout-button" hidden>ログアウト</button>
        <div class="theme-switch">
          <span>テーマ</span>
          <div class="theme-seg" role="group" aria-label="テーマ">
            <button type="button" data-theme-set="light">ライト</button>
            <button type="button" data-theme-set="dark">ダーク</button>
          </div>
        </div>
      </div>
    </nav>`;

  // スマホ：下部ナビ（真ん中の投稿だけ大きい丸ボタン）
  const bottomLinks = NAV_ITEMS.map((item) => {
    if (item.page === "post") {
      return `
        <a href="${item.href}" class="bottom-nav-post${activeClass(item)}" aria-label="${item.label}">
          ${NAV_ICONS[item.icon]}
        </a>`;
    }
    return `
      <a href="${item.href}" class="bottom-nav-link${activeClass(item)}">
        ${NAV_ICONS[item.icon]}<span>${item.label}</span>
      </a>`;
  }).join("");

  const bottomNav = `<nav class="bottom-nav">${bottomLinks}</nav>`;

  document.body.insertAdjacentHTML("afterbegin", topbar + sidebar + bottomNav);
}

// --- PCのサイドバーを広げる・たたむ ---
// <html> に sidebar-open を付け外しするだけ。広げた幅・本文のずれは CSS 側。
function setSidebarOpen(open) {
  document.documentElement.classList.toggle("sidebar-open", open);
  document.querySelector(".menu-button").setAttribute("aria-expanded", String(open));
  saveSetting("sidebar-open", open ? "1" : "0");
}

function setupSidebar() {
  const button = document.querySelector(".menu-button");
  button.setAttribute("aria-expanded", String(document.documentElement.classList.contains("sidebar-open")));
  button.addEventListener("click", () => {
    setSidebarOpen(!document.documentElement.classList.contains("sidebar-open"));
  });

  // 読み込んだ直後はアニメーションさせない（ready が付いてから動きを付ける）
  requestAnimationFrame(() => {
    requestAnimationFrame(() => document.documentElement.classList.add("ready"));
  });
}

// --- テーマ切替ボタン（setTheme・showSelectedThemeButton は js/theme.js） ---
function setupThemeButtons() {
  // PC：「ライト」「ダーク」の2つのボタン
  document.querySelectorAll("[data-theme-set]").forEach((button) => {
    button.addEventListener("click", () => setTheme(button.dataset.themeSet));
  });
  showSelectedThemeButton();

  // スマホ：押すたびにライト⇄ダークが入れ替わるボタン
  document.querySelector(".theme-toggle").addEventListener("click", () => {
    const now = document.documentElement.dataset.theme;
    setTheme(now === "dark" ? "light" : "dark");
  });
}

// 未ログインなら「ログイン」、ログイン中なら「ログアウト」を見せる（logout は js/supabase.js）
async function showAuthButtons() {
  const user = await getCurrentUser();
  if (user) {
    document.querySelectorAll(".logout-button").forEach((button) => {
      button.hidden = false;
      button.addEventListener("click", logout);
    });
  } else {
    document.querySelectorAll(".login-button").forEach((button) => {
      button.hidden = false;
    });
  }
}

renderNav();
setupSidebar();
setupThemeButtons();
showAuthButtons();
