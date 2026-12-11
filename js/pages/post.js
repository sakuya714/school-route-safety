// 投稿詳細ページ（post.html）の動き。
// URL の id で投稿を1件読み込み、共通の createPostDetail() で表示する。
// その下に、投稿の場所を示す小さい地図を出す（Issue #23）。

const postDetail = document.getElementById("post-detail");
const postStatus = document.getElementById("post-status");
const postId = new URLSearchParams(location.search).get("id");

function showPostStatus(message) {
  postStatus.textContent = message;
  postStatus.hidden = false;
}

// 投稿画像の公開URLから、Storage（post-images）の中のファイルの場所を取り出す
//   例）.../storage/v1/object/public/post-images/ユーザーID/xxx.webp → ユーザーID/xxx.webp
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

// 投稿を削除する（Issue #34）。確認してから消し、画像も Storage から消してマイページへ戻る
async function deletePost(post, deleteButton) {
  if (!window.confirm("この投稿を削除しますか？")) return;

  const user = await getCurrentUser();
  if (!user || user.id !== post.user_id) {
    showPostStatus("この投稿を削除する権限がありません。");
    return;
  }

  deleteButton.disabled = true;
  deleteButton.textContent = "削除中…";

  try {
    // RLS で消せなかったときはエラーにならず0件になるので、消えた行を受け取って確かめる
    const { data, error } = await supabaseClient
      .from("posts")
      .delete()
      .eq("id", post.id)
      .eq("user_id", user.id)
      .select("id");

    if (error) throw error;
    if (!data || data.length === 0) throw new Error("削除できた投稿が0件でした");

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
    deleteButton.disabled = false;
    deleteButton.textContent = "削除";
  }
}

// 投稿の場所に、危険度の色のピンを1本立てた小さい地図を出す（Issue #23）
function showPostMap(post) {
  if (post.latitude == null || post.longitude == null) {
    return;
  }
  // 地図は、入れる枠が見えている状態で作る（隠れていると大きさが測れず、灰色になる）
  document.getElementById("post-location").hidden = false;
  const map = createMap("post-map", { center: [post.latitude, post.longitude], zoom: 16 });
  // ページを下へスクロールしているときに、地図が勝手に拡大・縮小しないようにする
  map.scrollWheelZoom.disable();
  addDangerPin(map, post.latitude, post.longitude, post.danger_level);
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
      .select("id, user_id, title, description, danger_level, latitude, longitude, image_url, created_at")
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
    // いいね（#30）・通報（#32）は全員に、編集リンク（#33）と削除ボタン（#34）は自分の投稿のときだけ出す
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

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "post-delete-button";
        deleteButton.textContent = "削除";
        deleteButton.addEventListener("click", () => deletePost(post, deleteButton));
        actions.append(deleteButton);
      }
    } catch (error) {
      console.error("ログイン状態の確認に失敗しました", error);
    }
    postDetail.replaceChildren(detail);
    postStatus.hidden = true;
    showPostMap(post);
  } catch (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showPostStatus("投稿を読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

loadPost();
