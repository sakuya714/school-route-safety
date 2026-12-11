// 投稿ページ（post-new.html）の動き。
// 地図を押すと、その場所にピンが立ち、緯度・経度がフォームに入る（Issue #18）。
// 緯度・経度の入力欄は出さない（利用者は数字を知らないので、地図で選ぶだけにする）。
// 入力を検証して posts に保存し、成功したら投稿詳細へ移動する（Issue #19・#20）。
// 画像を選んだときは、先に Storage（post-images）へ上げて、その URL を一緒に保存する（Issue #21）。
// （要件定義書「9.4 投稿ページ」「22.2 地点指定UI」）

const map = createMap("post-map");

// 右下の「現在地」ボタン。押すと自分の位置に地図が移るので、そこから場所を選べる
addLocateButton(map);

const form = document.querySelector(".post-form");
const locationStatus = document.getElementById("location-status");
const locationText = document.getElementById("location-text");
const submitButton = form.querySelector('button[type="submit"]');
let selectedPin = null; // 選んだ場所のピン（2回目からは動かすだけ）

// 画像（Issue #21）
const imageInput = document.getElementById("post-image");
const imagePreview = document.getElementById("post-image-preview");
const imagePreviewEmpty = document.getElementById("post-image-preview-empty");
const imageError = document.getElementById("post-image-error");
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB（Storage のバケットの上限と同じ）
const IMAGE_EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
let selectedImage = null; // 選んだ画像ファイル（チェックに通ったものだけ）
let previewUrl = null; // プレビュー用の一時的な URL

const validationMessages = {
  title: document.getElementById("title-error"),
  location: document.getElementById("location-error"),
  content: document.getElementById("content-error"),
  dangerLevel: document.getElementById("danger-level-error"),
};

// 保存エラーを入力内容の近くに表示する。画面遷移するまではフォームの値を保持する。
const submitStatus = document.createElement("p");
submitStatus.className = "field-error";
submitStatus.setAttribute("role", "alert");
submitStatus.setAttribute("aria-live", "polite");
submitButton.before(submitStatus);

// 地図を押したら、その場所を選ぶ
map.on("click", (event) => {
  selectLocation(event.latlng);
});

// 選んだ場所にピンを立てて、緯度・経度をフォームに入れる
function selectLocation(latlng) {
  if (selectedPin) {
    selectedPin.setLatLng(latlng);
  } else {
    selectedPin = L.circleMarker(latlng, {
      radius: 11,
      color: "#ffffff", // ふち（地図の上で目立たせる）
      weight: 3,
      fillOpacity: 1,
    }).addTo(map);
    paintPin();
  }

  // 保存に使う値（小数6けた＝約10cm単位で十分）
  form.elements.latitude.value = latlng.lat.toFixed(6);
  form.elements.longitude.value = latlng.lng.toFixed(6);

  locationStatus.classList.add("is-selected");
  locationText.textContent = "場所を選びました（押し直すと変更）";
  clearValidationError("location", locationStatus);
}

// ピンの色を、選んでいる危険度の色にする（マップに出たときと同じ見た目）
function paintPin() {
  if (!selectedPin) {
    return;
  }
  // 危険度がまだ選ばれていないときは灰色（選ぶと色が付く）
  const level = DANGER_LEVELS[form.elements["danger-level"].value];
  selectedPin.setStyle({ fillColor: level ? level.color : "#9AA3AD" });
}

// 危険度を選び直したら、ピンの色も変える
form.querySelectorAll('input[name="danger-level"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    paintPin();
    clearValidationError("dangerLevel", form.querySelector(".danger-level-selector"));
  });
});

function showValidationError(name, element, message) {
  validationMessages[name].textContent = message;
  element.setAttribute("aria-invalid", "true");
}

function clearValidationError(name, element) {
  validationMessages[name].textContent = "";
  element.removeAttribute("aria-invalid");
}

const titleInput = form.elements.title;
const contentInput = form.elements.content;
titleInput.addEventListener("input", () => clearValidationError("title", titleInput));
contentInput.addEventListener("input", () => clearValidationError("content", contentInput));

// 画像を選んだら、形式と大きさを確かめてプレビューを出す
imageInput.addEventListener("change", () => {
  const file = imageInput.files && imageInput.files[0];
  selectedImage = null;
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }
  imagePreview.removeAttribute("src");
  imagePreview.hidden = true;
  imagePreviewEmpty.hidden = false;
  imageError.textContent = "";
  imageInput.removeAttribute("aria-invalid");

  if (!file) {
    return;
  }
  if (!IMAGE_EXTENSIONS[file.type]) {
    imageError.textContent = "JPEG・PNG・WebP形式の画像だけ選択できます。";
    imageInput.setAttribute("aria-invalid", "true");
    imageInput.value = "";
    return;
  }
  if (file.size > MAX_IMAGE_SIZE) {
    imageError.textContent = "画像は5MB以下にしてください。";
    imageInput.setAttribute("aria-invalid", "true");
    imageInput.value = "";
    return;
  }

  selectedImage = file;
  previewUrl = URL.createObjectURL(file);
  imagePreview.src = previewUrl;
  imagePreview.hidden = false;
  imagePreviewEmpty.hidden = true;
});

// 画像を Storage に上げて、場所（path）と公開URL（url）を返す。画像が無ければ null
// 置き場所は「ユーザーID/ランダムな名前.拡張子」（自分のフォルダにだけ上げられる。supabase/schema.sql）
async function uploadPostImage(userId) {
  if (!selectedImage) {
    return null;
  }
  const id = typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const path = `${userId}/${id}.${IMAGE_EXTENSIONS[selectedImage.type]}`;

  const { error } = await supabaseClient.storage
    .from("post-images")
    .upload(path, selectedImage, { contentType: selectedImage.type, upsert: false });
  if (error) {
    error.isImageUpload = true; // 画像のアップロードで失敗したことを、表示する文の切り替えに使う
    throw error;
  }

  const { data } = supabaseClient.storage.from("post-images").getPublicUrl(path);
  return { path, url: data.publicUrl };
}

// 保存に失敗したときは、先に上げた画像を消す（使われない画像を残さない）
async function removeUploadedImage(uploadedImage) {
  if (!uploadedImage) {
    return;
  }
  const { error } = await supabaseClient.storage.from("post-images").remove([uploadedImage.path]);
  if (error) {
    console.error("使わなかった画像を消せませんでした", error);
  }
}

function validateForm() {
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  const dangerLevel = form.querySelector('input[name="danger-level"]:checked');
  const hasLocation = Boolean(form.elements.latitude.value && form.elements.longitude.value);
  const invalidFields = [];

  clearValidationError("title", titleInput);
  clearValidationError("content", contentInput);
  clearValidationError("location", locationStatus);
  clearValidationError("dangerLevel", form.querySelector(".danger-level-selector"));

  if (!title) {
    showValidationError("title", titleInput, "タイトルを入力してください。");
    invalidFields.push(titleInput);
  } else if (title.length > 50) {
    showValidationError("title", titleInput, "タイトルは50文字以内で入力してください。");
    invalidFields.push(titleInput);
  }

  if (!hasLocation) {
    showValidationError("location", locationStatus, "地図を押して場所を選択してください。");
    invalidFields.push(locationStatus);
  }

  if (!content) {
    showValidationError("content", contentInput, "危険情報を入力してください。");
    invalidFields.push(contentInput);
  }

  if (!dangerLevel) {
    showValidationError("dangerLevel", form.querySelector(".danger-level-selector"), "危険度を選択してください。");
    invalidFields.push(form.querySelector('input[name="danger-level"]')); // 最初のボタンにカーソルを合わせる
  }

  if (invalidFields.length > 0) {
    invalidFields[0].focus();
    return null;
  }

  return { title, content, dangerLevel: dangerLevel.value };
}

// Issue #19・#20: 検証後に投稿を保存し、成功したら詳細ページへ移動する。
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitStatus.textContent = "";

  // クリック連打や処理中の再送信による重複投稿を防ぐ。
  if (submitButton.disabled) {
    return;
  }

  const values = validateForm();
  if (!values) {
    return;
  }

  if (!supabaseClient) {
    submitStatus.textContent = "投稿を保存できません。DBの接続設定を確認してください。";
    return;
  }

  submitButton.disabled = true;
  const originalButtonText = submitButton.textContent;
  let saved = false;
  let uploadedImage = null;
  submitButton.textContent = "投稿中…";

  try {
    const user = await getCurrentUser();
    if (!user) {
      submitStatus.textContent = "ログイン状態を確認できません。ログインし直してから、もう一度お試しください。";
      return;
    }

    uploadedImage = await uploadPostImage(user.id);

    const { data: post, error } = await supabaseClient
      .from("posts")
      .insert({
        user_id: user.id,
        title: values.title,
        description: values.content,
        danger_level: values.dangerLevel,
        latitude: Number(form.elements.latitude.value),
        longitude: Number(form.elements.longitude.value),
        image_url: uploadedImage ? uploadedImage.url : null,
      })
      .select("id")
      .single();

    if (error || !post) {
      await removeUploadedImage(uploadedImage);
      console.error("投稿の保存に失敗しました", error);
      submitStatus.textContent = "投稿を保存できませんでした。時間をおいて、もう一度お試しください。";
      return;
    }

    saved = true;
    location.href = `post.html?id=${encodeURIComponent(post.id)}`;
  } catch (error) {
    await removeUploadedImage(uploadedImage);
    console.error("投稿の保存に失敗しました", error);
    submitStatus.textContent = error && error.isImageUpload
      ? "画像をアップロードできませんでした。通信状態を確認して、もう一度お試しください。"
      : "投稿を保存できませんでした。通信状態を確認して、もう一度お試しください。";
  } finally {
    // 保存できたときは、ページが移るまでボタンを止めたままにする（2回押しで2件できないように）。
    // 失敗したときだけ、もう一度送れるようにボタンを戻す。
    if (!saved) {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  }
});

// ページを離れるときに、プレビュー用の一時的な URL を片付ける
window.addEventListener("beforeunload", () => {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
  }
});
