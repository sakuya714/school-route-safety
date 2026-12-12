// マイページ（mypage.html）：プロフィール・自分の投稿・いいねした投稿。
// PCでは、投稿を押すと右側に詳細を出す。せまい画面では投稿詳細ページ（post.html）へ移る。

const mypageName = document.getElementById("mypage-name");
const mypageAvatar = document.getElementById("mypage-avatar");
const mypageStatus = document.getElementById("mypage-status");
const mypagePostsStatus = document.getElementById("mypage-posts-status");
const mypagePostsList = document.getElementById("mypage-posts-list");
const mypageTabs = [...document.querySelectorAll("[data-post-list]")];
let mypageUser = null; // ログイン中のユーザー（initMyPage で入れる）

function showProfileStatus(message) {
  mypageStatus.textContent = message;
  mypageStatus.hidden = false;
}

// プロフィール（表示名・アイコン）を読み込む
async function loadMyProfile(user) {
  try {
    const { data: profile, error } = await supabaseClient
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("プロフィールの読み込みに失敗しました", error);
      mypageName.textContent = "名前未設定";
      showProfileStatus("プロフィールを読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
      return;
    }

    mypageName.textContent = profile?.display_name?.trim() || "名前未設定";

    if (profile?.avatar_url) {
      const fallback = mypageAvatar.firstElementChild; // 人のマーク
      const avatar = document.createElement("img");
      avatar.className = "mypage-avatar-image";
      avatar.src = profile.avatar_url;
      avatar.alt = "";
      // 画像が読めなかったら、人のマークに戻す
      avatar.addEventListener("error", () => {
        mypageAvatar.replaceChildren(fallback);
      });
      mypageAvatar.replaceChildren(avatar);
    }

    mypageStatus.hidden = true;
  } catch (error) {
    console.error("プロフィールの読み込みに失敗しました", error);
    mypageName.textContent = "名前未設定";
    showProfileStatus("プロフィールを読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

// 自分の投稿（新しい順）
async function loadMyPosts() {
  const { data, error } = await supabaseClient
    .from("posts")
    .select(POST_COLUMNS)
    .eq("user_id", mypageUser.id)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

// いいねした投稿（likes から投稿IDを集めて、posts を新しい順に読む）
async function loadLikedPosts() {
  const { data: likes, error: likesError } = await supabaseClient
    .from("likes")
    .select("post_id")
    .eq("user_id", mypageUser.id);

  if (likesError) throw likesError;
  const postIds = (likes || []).map((like) => like.post_id);
  if (postIds.length === 0) return [];

  const { data: posts, error: postsError } = await supabaseClient
    .from("posts")
    .select(POST_COLUMNS)
    .in("id", postIds)
    .order("created_at", { ascending: false });

  if (postsError) throw postsError;
  return posts || [];
}

// タブを押したときに、その一覧を読み込んで表示する（listType は "mine" か "liked"）
let postListRequest = 0; // タブを素早く切り替えたとき、古い一覧で上書きしないための番号

async function showPostList(listType) {
  const request = ++postListRequest;
  closeDetail();
  // 開いているタブを URL に残す（投稿詳細ページから戻ったときに、同じタブを開くため）
  history.replaceState(null, "", listType === "liked" ? "#liked" : location.pathname);
  mypageTabs.forEach((tab) => {
    const selected = tab.dataset.postList === listType;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });

  const activeTab = mypageTabs.find((tab) => tab.dataset.postList === listType);
  mypagePostsList.setAttribute("aria-labelledby", activeTab.id);
  mypagePostsList.replaceChildren();
  mypagePostsStatus.textContent = "投稿を読み込んでいます…";
  mypagePostsStatus.hidden = false;

  try {
    const posts = listType === "liked" ? await loadLikedPosts() : await loadMyPosts();
    if (request !== postListRequest) return;
    if (posts.length === 0) {
      mypagePostsStatus.textContent = listType === "liked"
        ? "まだいいねした投稿がありません"
        : "まだ投稿がありません";
      return;
    }

    mypagePostsList.replaceChildren(...posts.map((post) => {
      const card = createPostCard(post, listType === "liked" ? "liked" : null);
      card.addEventListener("click", (event) => {
        // せまい画面や、新しいタブで開く操作（Ctrl・⌘ などを押しながら）のときは、ふつうのリンクとして動かす
        if (!wideScreen.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openDetail(post, card, listType);
      });
      return card;
    }));
    mypagePostsStatus.hidden = true;
  } catch (error) {
    if (request !== postListRequest) return;
    console.error("投稿一覧の読み込みに失敗しました", error);
    mypagePostsStatus.textContent = "投稿一覧を読み込めませんでした。時間をおいて、ページを再読み込みしてください。";
  }
}

// --- 右側に出す投稿の詳細（PCだけ） ---

const wideScreen = window.matchMedia("(min-width: 1024px)"); // css/pages/mypage.css で右側を出す幅と同じ
const detailEmpty = document.getElementById("mypage-detail-empty");
const detailView = document.getElementById("mypage-detail");
const detailContent = document.getElementById("mypage-detail-content");
const detailError = document.getElementById("mypage-detail-error");
let detailRequest = 0; // 続けて別の投稿を押したとき、古い詳細で上書きしないための番号

async function openDetail(post, card, listType) {
  const request = ++detailRequest;
  selectCard(card);

  let view;
  try {
    view = await createPostView(post, {
      canEdit: listType === "mine", // 「いいねした投稿」では、自分の投稿でも編集・削除を出さない
      onDeleted: () => showPostList("mine"),
      onError: (message) => {
        detailError.textContent = message;
        detailError.hidden = false;
      },
    });
  } catch (error) {
    console.error("投稿の詳細を表示できませんでした", error);
    if (request === detailRequest) location.href = card.href; // 右に出せないときは、詳細ページを開く
    return;
  }
  if (request !== detailRequest) return;

  detailError.hidden = true;
  detailContent.replaceChildren(view);
  detailEmpty.hidden = true;
  // いったん隠してから出すと、投稿を変えるたびに、ふわっと出る動きがつく
  detailView.hidden = true;
  void detailView.offsetWidth;
  detailView.hidden = false;
  detailView.parentElement.scrollTop = 0;
  showPostLocation(post);
}

function closeDetail() {
  detailRequest++;
  selectCard(null);
  detailView.hidden = true;
  detailEmpty.hidden = false;
}

// いま右に出している投稿のカードに色を付ける
function selectCard(card) {
  mypagePostsList.querySelectorAll(".post-card.is-selected").forEach((selected) => {
    selected.classList.remove("is-selected");
  });
  if (card) card.classList.add("is-selected");
}

// 閉じる：×ボタン・Esc キー（通報の画面を開いているあいだの Esc は、その画面を閉じるだけ）
document.getElementById("mypage-detail-close").addEventListener("click", closeDetail);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
    closeDetail();
  }
});

// ログインを確かめてから、プロフィールと「自分の投稿」を読み込む
async function initMyPage() {
  if (!supabaseClient) {
    mypageName.textContent = "名前未設定";
    showProfileStatus("プロフィールを読み込めませんでした。DBの接続設定を確認してください。");
    mypagePostsStatus.textContent = "投稿一覧を読み込めませんでした。DBの接続設定を確認してください。";
    mypagePostsStatus.hidden = false;
    return;
  }

  mypageUser = await requireLogin();
  if (!mypageUser) return;

  mypageTabs.forEach((tab) => {
    tab.addEventListener("click", () => showPostList(tab.dataset.postList));
  });
  const firstTab = location.hash === "#liked" ? "liked" : "mine";
  await Promise.all([loadMyProfile(mypageUser), showPostList(firstTab)]);
}

initMyPage();
