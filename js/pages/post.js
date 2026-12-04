// 投稿詳細ページ（post.html）。
const postDetail = document.getElementById("post-detail");
const postStatus = document.getElementById("post-status");
const postId = new URLSearchParams(location.search).get("id");

function showPostStatus(message) {
  postStatus.textContent = message;
  postStatus.hidden = false;
}

function getPostImagePath(imageUrl) {
  if (!imageUrl) return null;
  try {
    const marker = "/storage/v1/object/public/post-images/";
    const index = imageUrl.indexOf(marker);
    if (index === -1) return null;
    return decodeURIComponent(imageUrl.slice(index + marker.length).split("?")[0]);
  } catch (error) {
    return null;
  }
}

async function deletePost(post) {
  if (!window.confirm("この投稿を削除しますか？")) return;

  const user = await getCurrentUser();
  if (!user || user.id !== post.user_id) {
    showPostStatus("この投稿を削除する権限がありません。");
    return;
  }

  const deleteButton = document.querySelector(".post-delete-button");
  if (deleteButton) {
    deleteButton.disabled = true;
    deleteButton.textContent = "削除中…";
  }

  try {
    const { error } = await supabaseClient
      .from("posts")
      .delete()
      .eq("id", post.id)
      .eq("user_id", user.id);

    if (error) throw error;

    const imagePath = getPostImagePath(post.image_url);
    if (imagePath) {
      const { error: storageError } = await supabaseClient.storage
        .from("post-images")
        .remove([imagePath]);
      if (storageError) console.error("投稿画像の削除に失敗しました", storageError);
    }

    location.href = "mypage.html";
  } catch (error) {
    console.error("投稿の削除に失敗しました", error);
    showPostStatus("投稿を削除できませんでした。時間をおいて、もう一度お試しください。");
    if (deleteButton) {
      deleteButton.disabled = false;
      deleteButton.textContent = "削除";
    }
  }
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

    const user = await getCurrentUser();
    if (user && user.id === post.user_id) {
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "post-delete-button";
      deleteButton.textContent = "削除";
      deleteButton.addEventListener("click", () => deletePost(post));
      actions.append(deleteButton);
    }

    postDetail.replaceChildren(detail);
    postStatus.hidden = true;
  } catch (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showPostStatus("投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

loadPost();
