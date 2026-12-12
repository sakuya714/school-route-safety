// 投稿詳細ページ（post.html）の動き。
// URL の id で投稿を1件読み込み、共通の js/post-view.js で詳細と場所の地図を出す。

const postDetail = document.getElementById("post-detail");
const postStatus = document.getElementById("post-status");
const postParams = new URLSearchParams(location.search);
const postId = postParams.get("id");
// マイページの「いいねした投稿」から来たとき（js/post-card.js が ?from=liked を付ける）
const fromLiked = postParams.get("from") === "liked";

function showPostStatus(message) {
  postStatus.textContent = message;
  postStatus.hidden = false;
}

// 左上の戻るボタン。ログイン中はマイページ（来たときと同じタブ）、未ログインならマップへ戻す
async function setupBackLink() {
  const backLink = document.getElementById("back-link");
  const user = await getCurrentUser();
  if (!user) {
    backLink.href = "index.html";
    document.getElementById("back-link-text").textContent = "マップに戻る";
  } else if (fromLiked) {
    backLink.href = "mypage.html#liked";
  }
  backLink.hidden = false;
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
      .select(POST_COLUMNS)
      .eq("id", postId)
      .maybeSingle();

    // 22P02：URL の id の形が正しくない（そういう投稿は無いので、下の「見つかりません」にする）
    if (error && error.code !== "22P02") throw error;
    if (!post) {
      showPostStatus("投稿が見つかりません");
      return;
    }

    const view = await createPostView(post, {
      canEdit: !fromLiked,
      onDeleted: () => {
        location.href = "mypage.html";
      },
      onError: showPostStatus,
    });
    postDetail.replaceChildren(view);
    postStatus.hidden = true;
    showPostLocation(post);
  } catch (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showPostStatus("投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

setupBackLink();
loadPost();
