// マイページ（mypage.html）：プロフィール・自分の投稿・いいねした投稿。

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
    .select("id, title, danger_level, image_url, created_at")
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
    .select("id, title, danger_level, image_url, created_at")
    .in("id", postIds)
    .order("created_at", { ascending: false });

  if (postsError) throw postsError;
  return posts || [];
}

// タブを押したときに、その一覧を読み込んで表示する（listType は "mine" か "liked"）
let postListRequest = 0; // タブを素早く切り替えたとき、古い一覧で上書きしないための番号

async function showPostList(listType) {
  const request = ++postListRequest;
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

    mypagePostsList.replaceChildren(...posts.map((post) => createPostCard(post)));
    mypagePostsStatus.hidden = true;
  } catch (error) {
    if (request !== postListRequest) return;
    console.error("投稿一覧の読み込みに失敗しました", error);
    mypagePostsStatus.textContent = "投稿一覧を読み込めませんでした。時間をおいて、ページを再読み込みしてください。";
  }
}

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
  await Promise.all([loadMyProfile(mypageUser), showPostList("mine")]);
}

initMyPage();
