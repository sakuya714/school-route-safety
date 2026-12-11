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
    const detail = createPostDetail(post, authorName);
    // いいね（#30）・通報（#32）は全員に、編集リンク（#33）は自分の投稿のときだけ出す
    const actions = detail.querySelector(".post-detail-actions");
    actions.append(await createLikeButton(post.id));
    actions.append(await createReportButton(post.id));
    try {
      const user = await getCurrentUser();
      if (user && user.id === post.user_id) {
        const editLink = document.createElement("a");
        editLink.className = "post-edit-link";
        editLink.href = `post-edit.html?id=${encodeURIComponent(post.id)}`;
        editLink.textContent = "投稿を編集";
        editLink.setAttribute("aria-label", "この投稿を編集");
        actions.append(editLink);
      }
    } catch (error) {
      console.error("ログイン状態の確認に失敗しました", error);
    }
    postDetail.replaceChildren(detail);
    postStatus.hidden = true;
  } catch (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showPostStatus("投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

loadPost();
