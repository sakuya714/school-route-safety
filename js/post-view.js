// 投稿1件をまるごと（詳細・いいね・通報・編集・削除・場所の地図）出す共通の処理。
// 投稿詳細ページ（post.html）と、マイページの右側（mypage.html）で使う。
// 先に js/map.js・js/post-detail.js・js/like.js・js/report.js・js/post-image.js を読み込んでおく。

// 投稿を出すのに必要な列（posts テーブル）
const POST_COLUMNS =
  "id, user_id, title, description, danger_level, latitude, longitude, image_url, created_at";

// 投稿の詳細（写真・本文・ボタン）を作って返す。
//   例）const view = await createPostView(post, { onDeleted: () => { location.href = "mypage.html"; }, onError: showMessage });
//
// いいね（#30）・通報（#32）は全員に、編集リンク（#33）と削除ボタン（#34）は自分の投稿のときだけ出す。
//   canEdit：false にすると、自分の投稿でも編集・削除を出さない（「いいねした投稿」から開いたとき）
//   onDeleted：削除できたときにすること　　onError：削除できなかったときに、理由の文を受け取る
async function createPostView(post, { canEdit = true, onDeleted, onError }) {
  const authorName = await loadAuthorName(post.user_id);
  const detail = createPostDetail(post, authorName);
  const actions = detail.querySelector(".post-detail-actions");
  actions.append(await createLikeButton(post.id));
  actions.append(await createReportButton(post.id));

  if (canEdit) {
    try {
      const user = await getCurrentUser();
      if (user && user.id === post.user_id) {
        actions.append(createOwnerButtons(post, onDeleted, onError));
      }
    } catch (error) {
      console.error("ログイン状態の確認に失敗しました", error);
    }
  }
  return detail;
}

// 自分の投稿に出す「編集」リンクと「削除」ボタン
function createOwnerButtons(post, onDeleted, onError) {
  const editLink = document.createElement("a");
  editLink.className = "post-edit-link";
  editLink.href = `post-edit.html?id=${encodeURIComponent(post.id)}`;
  editLink.textContent = "編集";
  editLink.setAttribute("aria-label", "この投稿を編集");

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "post-delete-button";
  deleteButton.textContent = "削除";
  deleteButton.addEventListener("click", async () => {
    if (!window.confirm("この投稿を削除しますか？")) return;

    deleteButton.disabled = true;
    deleteButton.textContent = "削除中…";
    const message = await deletePost(post);
    if (message) {
      onError(message);
      deleteButton.disabled = false;
      deleteButton.textContent = "削除";
      return;
    }
    onDeleted();
  });

  // 折り返すときに片方だけ次の行へ落ちないよう、2つをまとめる
  const group = document.createElement("span");
  group.className = "post-owner-actions";
  group.append(editLink, deleteButton);
  return group;
}

// 投稿を削除する（Issue #34）。画像も Storage から消す。
// 消せたら null、消せなかったら画面に出す文を返す
async function deletePost(post) {
  try {
    const user = await getCurrentUser();
    if (!user || user.id !== post.user_id) {
      return "この投稿を削除する権限がありません。";
    }

    // RLS で消せなかったときはエラーにならず0件になるので、消えた行を受け取って確かめる
    const { data, error } = await supabaseClient
      .from("posts")
      .delete()
      .eq("id", post.id)
      .eq("user_id", user.id)
      .select("id");

    if (error) throw error;
    if (!data || data.length === 0) throw new Error("削除できた投稿が0件でした");

    // 画像も Storage から消す（js/post-image.js）
    await removePostImage(getPostImagePath(post.image_url));
    return null;
  } catch (error) {
    console.error("投稿の削除に失敗しました", error);
    return "投稿を削除できませんでした。時間をおいて、もう一度お試しください。";
  }
}

// 投稿の場所に、危険度の色のピンを1本立てた小さい地図を出す（Issue #23）。
// HTML に #post-location（見出しごとの枠。最初は hidden）と #post-map（地図を入れる枠）を置いておく。
// 2回目からは同じ地図を使い、場所とピンだけを変える
let locationMap = null;
let locationPin = null;

function showPostLocation(post) {
  const section = document.getElementById("post-location");
  const hasLocation = post.latitude != null && post.longitude != null;
  section.hidden = !hasLocation;
  if (!hasLocation) return;

  // 地図は、入れる枠が見えている状態で作る（隠れていると大きさが測れず、灰色になる）
  const center = [post.latitude, post.longitude];
  if (!locationMap) {
    locationMap = createMap("post-map", { center, zoom: 16 });
    // ページを下へスクロールしているときに、地図が勝手に拡大・縮小しないようにする
    locationMap.scrollWheelZoom.disable();
  } else {
    locationMap.invalidateSize({ animate: false });
    locationMap.setView(center, 16, { animate: false });
    if (locationPin) locationPin.remove();
  }
  locationPin = addDangerPin(locationMap, post.latitude, post.longitude, post.danger_level);
}
