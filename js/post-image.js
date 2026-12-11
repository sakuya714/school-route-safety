// 投稿の画像の共通の道具（投稿ページ post-new.html と 投稿編集ページ post-edit.html で使う）。
// 画像の選択・チェック・プレビュー、Storage（post-images）への保存と削除。
// （要件定義書「FR-12 画像アップロード」「15. バリデーション」、Issue #21）
//
//   例）const picker = setupPostImagePicker("post-image");   // 画像を選ぶ欄の id
//       picker.file                                          // チェックに通った画像（無ければ null）
//       const uploaded = await uploadPostImage(picker.file, user.id);  // → { path, url }

const POST_IMAGE_MAX_SIZE = 5 * 1024 * 1024; // 5MB（Storage のバケットの上限と同じ。supabase/schema.sql）
const POST_IMAGE_EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// 画像として使えるかを調べる。使えなければ日本語の理由、使えれば "" を返す
function checkPostImage(file) {
  if (!POST_IMAGE_EXTENSIONS[file.type]) {
    return "JPEG・PNG・WebP形式の画像だけ選択できます。";
  }
  if (file.size > POST_IMAGE_MAX_SIZE) {
    return "画像は5MB以下にしてください。";
  }
  return "";
}

// 画像を選ぶ欄を動かす。inputId の欄と、その近くの次の要素を使う（id は inputId から作る）
//   inputId + "-preview"        選んだ画像のプレビュー（<img>）
//   inputId + "-preview-empty"  まだ選んでいないときの文
//   inputId + "-error"          エラーの文
// 戻り値の .file に、チェックに通った画像が入る。onChange は選び直すたびに呼ばれる。
function setupPostImagePicker(inputId, onChange) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(inputId + "-preview");
  const empty = document.getElementById(inputId + "-preview-empty");
  const error = document.getElementById(inputId + "-error");
  const picker = { file: null };
  let previewUrl = null; // プレビュー用の一時的な URL

  // プレビューを消して、選んでいない状態の見た目に戻す
  function clearPreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    preview.removeAttribute("src");
    preview.hidden = true;
    empty.hidden = false;
  }

  // 前に選んだ画像・エラー・プレビューを消す（選んだファイル欄そのものは触らない）
  function clearSelection() {
    picker.file = null;
    error.textContent = "";
    input.removeAttribute("aria-invalid");
    clearPreview();
  }

  // 選んだ画像を取り消す（編集ページの「画像を外す」などで使う）
  picker.reset = () => {
    clearSelection();
    input.value = "";
  };

  input.addEventListener("change", () => {
    // 先に選んだファイルを受け取ってから、前の状態を消す
    const file = input.files && input.files[0];
    clearSelection();
    if (file) {
      const message = checkPostImage(file);
      if (message) {
        error.textContent = message;
        input.setAttribute("aria-invalid", "true");
        input.value = "";
      } else {
        picker.file = file;
        previewUrl = URL.createObjectURL(file);
        preview.src = previewUrl;
        preview.hidden = false;
        empty.hidden = true;
      }
    }
    if (onChange) {
      onChange(picker.file);
    }
  });

  // ページを離れるときに、プレビュー用の一時的な URL を片付ける
  window.addEventListener("beforeunload", clearPreview);

  return picker;
}

// 画像を Storage に上げて、場所（path）と公開URL（url）を返す
// 置き場所は「ユーザーID/ランダムな名前.拡張子」（自分のフォルダにだけ上げられる。supabase/schema.sql）
async function uploadPostImage(file, userId) {
  const id = typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const path = `${userId}/${id}.${POST_IMAGE_EXTENSIONS[file.type]}`;

  const { error } = await supabaseClient.storage
    .from("post-images")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) {
    error.isImageUpload = true; // 画像のアップロードで失敗したことを、表示する文の切り替えに使う
    throw error;
  }

  const { data } = supabaseClient.storage.from("post-images").getPublicUrl(path);
  return { path, url: data.publicUrl };
}

// Storage の画像を消す（消せなくても投稿の操作は止めない。コンソールに出すだけ）
async function removePostImage(path) {
  if (!path) {
    return;
  }
  const { error } = await supabaseClient.storage.from("post-images").remove([path]);
  if (error) {
    console.error("画像を消せませんでした", error);
  }
}

// 画像の公開URLから、Storage（post-images）の中の場所を取り出す
//   例）.../storage/v1/object/public/post-images/ユーザーID/xxx.webp → ユーザーID/xxx.webp
function getPostImagePath(imageUrl) {
  if (!imageUrl) {
    return null;
  }
  const marker = "/storage/v1/object/public/post-images/";
  const index = imageUrl.indexOf(marker);
  if (index === -1) {
    return null;
  }
  try {
    return decodeURIComponent(imageUrl.slice(index + marker.length).split("?")[0]);
  } catch (error) {
    return null;
  }
}
