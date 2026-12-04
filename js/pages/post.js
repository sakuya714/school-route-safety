// 投稿詳細ページ（post.html）。
const postDetail = document.getElementById("post-detail");
const postStatus = document.getElementById("post-status");
const postId = new URLSearchParams(location.search).get("id");

function showPostStatus(message) {
  postStatus.textContent = message;
  postStatus.hidden = false;
}

async function loadPost() {
  if (!postId) return showPostStatus("投稿が見つかりません");
  if (!supabaseClient) return showPostStatus("投稿を読み込めませんでした。DBの接続設定を確認してください。");

  try {
    const { data: post, error } = await supabaseClient
      .from("posts")
      .select("id, user_id, title, description, danger_level, image_url, created_at")
      .eq("id", postId)
      .maybeSingle();

    if (error) throw error;
    if (!post) return showPostStatus("投稿が見つかりません");

    const authorName = await loadAuthorName(post.user_id);
    const detail = createPostDetail(post, authorName);
    const actions = detail.querySelector(".post-detail-actions");
    actions.append(await createLikeButton(post.id));
    actions.append(await createReportButton(post.id));
    postDetail.replaceChildren(detail);
    postStatus.hidden = true;
  } catch (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showPostStatus("投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

loadPost();
