// マイページ（mypage.html）のプロフィールと自分の投稿一覧。

const mypageName = document.getElementById("mypage-name");
const mypageAvatar = document.getElementById("mypage-avatar");
const mypageStatus = document.getElementById("mypage-status");
const mypagePostsStatus = document.getElementById("mypage-posts-status");
const mypagePostsList = document.getElementById("mypage-posts-list");

function showProfileStatus(message) {
  mypageStatus.textContent = message;
  mypageStatus.hidden = false;
}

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
      const avatar = document.createElement("img");
      avatar.className = "mypage-avatar-image";
      avatar.src = profile.avatar_url;
      avatar.alt = "";
      avatar.addEventListener("error", () => avatar.remove());
      mypageAvatar.replaceChildren(avatar);
    }

    mypageStatus.hidden = true;
  } catch (error) {
    console.error("プロフィールの読み込みに失敗しました", error);
    mypageName.textContent = "名前未設定";
    showProfileStatus("プロフィールを読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

async function loadMyPosts(user) {
  try {
    const { data: posts, error } = await supabaseClient
      .from("posts")
      .select("id, title, danger_level, image_url, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("投稿の読み込みに失敗しました", error);
      mypagePostsStatus.textContent = "投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。";
      mypagePostsStatus.hidden = false;
      return;
    }

    if (!posts || posts.length === 0) {
      mypagePostsStatus.textContent = "まだ投稿がありません";
      mypagePostsStatus.hidden = false;
      mypagePostsList.replaceChildren();
      return;
    }

    mypagePostsStatus.hidden = true;
    mypagePostsList.replaceChildren(...posts.map((post) => createPostCard(post)));
  } catch (error) {
    console.error("投稿の読み込みに失敗しました", error);
    mypagePostsStatus.textContent = "投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。";
    mypagePostsStatus.hidden = false;
  }
}

async function initMyPage() {
  if (!supabaseClient) {
    mypageName.textContent = "名前未設定";
    showProfileStatus("プロフィールを読み込めませんでした。DBの接続設定を確認してください。");
    mypagePostsStatus.textContent = "投稿を読み込めませんでした。DBの接続設定を確認してください。";
    mypagePostsStatus.hidden = false;
    return;
  }

  const user = await requireLogin();
  if (!user) {
    return;
  }

  await Promise.all([loadMyProfile(user), loadMyPosts(user)]);
}

initMyPage();
