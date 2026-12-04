// 投稿ページ（post-new.html）の動き。
// 地図を押すと、その場所にピンが立ち、緯度・経度がフォームに入る（Issue #18）。
// 緯度・経度の入力欄は出さない（利用者は数字を知らないので、地図で選ぶだけにする）。
// 入力を検証して posts に保存し、成功したら投稿詳細へ移動する（Issue #19・#20・#21）。

const map = createMap("post-map");
addLocateButton(map);

const form = document.querySelector(".post-form");
const locationStatus = document.getElementById("location-status");
const locationText = document.getElementById("location-text");
const submitButton = form.querySelector('button[type="submit"]');
const imageInput = document.getElementById("post-image");
const imagePreview = document.getElementById("post-image-preview");
const imagePreviewEmpty = document.getElementById("post-image-preview-empty");
const imageError = document.getElementById("post-image-error");
let selectedPin = null;
let selectedImage = null;
let previewUrl = null;

const validationMessages = {
  title: document.getElementById("title-error"),
  location: document.getElementById("location-error"),
  content: document.getElementById("content-error"),
  dangerLevel: document.getElementById("danger-level-error"),
};

const submitStatus = document.createElement("p");
submitStatus.className = "field-error";
submitStatus.setAttribute("role", "alert");
submitStatus.setAttribute("aria-live", "polite");
submitButton.before(submitStatus);

map.on("click", (event) => selectLocation(event.latlng));

function selectLocation(latlng) {
  if (selectedPin) {
    selectedPin.setLatLng(latlng);
  } else {
    selectedPin = L.circleMarker(latlng, {
      radius: 11,
      color: "#ffffff",
      weight: 3,
      fillOpacity: 1,
    }).addTo(map);
    paintPin();
  }
  form.elements.latitude.value = latlng.lat.toFixed(6);
  form.elements.longitude.value = latlng.lng.toFixed(6);
  locationStatus.classList.add("is-selected");
  locationText.textContent = "場所を選びました（押し直すと変更）";
  clearValidationError("location", locationStatus);
}

function paintPin() {
  if (!selectedPin) return;
  const level = DANGER_LEVELS[form.elements["danger-level"].value];
  selectedPin.setStyle({ fillColor: level ? level.color : "#9AA3AD" });
}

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

  if (!file) return;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    imageError.textContent = "JPEG・PNG・WebP形式の画像だけ選択できます。";
    imageInput.setAttribute("aria-invalid", "true");
    imageInput.value = "";
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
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
    invalidFields.push(form.querySelector('input[name="danger-level"]'));
  }
  if (imageInput.getAttribute("aria-invalid") === "true") {
    invalidFields.push(imageInput);
  }
  if (invalidFields.length > 0) {
    invalidFields[0].focus();
    return null;
  }
  return { title, content, dangerLevel: dangerLevel.value };
}

async function uploadPostImage(userId) {
  if (!selectedImage) return null;

  const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const id = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const path = `${userId}/${id}.${extensions[selectedImage.type]}`;
  const { error: uploadError } = await supabaseClient.storage
    .from("post-images")
    .upload(path, selectedImage, { contentType: selectedImage.type, upsert: false });

  if (uploadError) throw uploadError;
  const { data } = supabaseClient.storage.from("post-images").getPublicUrl(path);
  return { path, url: data.publicUrl };
}

form.addEventListener("submit", async (event) => {
  event.preventEvent && event.preventEvent();
  event.preventDefault();
  submitStatus.textContent = "";
  if (submitButton.disabled) return;

  const values = validateForm();
  if (!values) return;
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
      if (uploadedImage) {
        await supabaseClient.storage.from("post-images").remove([uploadedImage.path]);
      }
      console.error("投稿の保存に失敗しました", error);
      submitStatus.textContent = "投稿を保存できませんでした。時間をおいて、もう一度お試しください。";
      return;
    }

    saved = true;
    location.href = `post.html?id=${encodeURIComponent(post.id)}`;
  } catch (error) {
    if (uploadedImage) {
      await supabaseClient.storage.from("post-images").remove([uploadedImage.path]);
    }
    console.error("投稿の保存に失敗しました", error);
    submitStatus.textContent = "画像をアップロードできませんでした。通信状態とストレージ設定を確認して、もう一度お試しください。";
  } finally {
    if (!saved) {
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  }
});

window.addEventListener("beforeunload", () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
});
