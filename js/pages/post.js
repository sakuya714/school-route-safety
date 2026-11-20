// 投稿詳細ページ（post.html）の動き。
// URL の id で投稿を1件読み込み、共通の createPostDetail() で表示する。

const postDetail = document.getElementById("post-detail");
const postStatus = document.getElementById("post-status");
const postId = new URLSearchParams(location.search).get("id");

function showPostStatus(message) {
  postStatus.textContent = message;
  postStatus.hidden = false;
}

async function loadPost() {
  if (!postId) {
    showPostStatus("投稿が見つかりません");
    return;
  }

  if (!supabaseClient) {
    showPostStatus("投稿を読み込めませんでした。DBの接続設定を確認してください。");
    return;
  }

  try {
    const { data: post, error } = await supabaseClient
      .from("posts")
      .select("id, user_id, title, description, danger_level, image_url, created_at")
      .eq("id", postId)
      .maybeSingle();

    if (error) {
      console.error("投稿の読み込みに失敗しました", error);
      showPostStatus("投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
      return;
    }

    if (!post) {
      showPostStatus("投稿が見つかりません");
      return;
    }

    const authorName = await loadAuthorName(post.user_id);
    postDetail.replaceChildren(createPostDetail(post, authorName));
    postStatus.hidden = true;
  } catch (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showPostStatus("投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

// 投稿者名を取れなくても、投稿詳細は「投稿者不明」として表示する。
async function loadAuthorName(userId) {
  if (!userId) {
    return null;
  }

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data.display_name;
}

loadPost();
