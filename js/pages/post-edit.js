// 投稿編集ページ。本人の投稿だけを表示・更新する（DB側のRLSも必須）。
const postId = new URLSearchParams(location.search).get("id");
const status = document.getElementById("edit-status");
const form = document.getElementById("post-edit-form");
const saveButton = document.getElementById("save-post");
const saveError = document.getElementById("save-error");
const locationStatus = document.getElementById("location-status");
const locationText = document.getElementById("location-text");
const imageGroup = document.getElementById("current-image-group");
const currentImage = document.getElementById("current-image");
const errorMessages = {
  title: document.getElementById("title-error"),
  content: document.getElementById("content-error"),
  location: document.getElementById("location-error"),
  danger: document.getElementById("danger-level-error"),
};
let originalPost = null;
let marker = null;

const map = createMap("post-edit-map");
addLocateButton(map);
map.on("click", ({ latlng }) => setLocation(latlng.lat, latlng.lng));

function showStatus(message) {
  status.textContent = message;
  status.hidden = false;
}

function setLocation(latitude, longitude) {
  form.elements.latitude.value = Number(latitude).toFixed(6);
  form.elements.longitude.value = Number(longitude).toFixed(6);
  const point = [Number(latitude), Number(longitude)];
  if (marker) {
    marker.setLatLng(point);
  } else {
    marker = L.circleMarker(point, {
      radius: 11,
      color: "#ffffff",
      weight: 3,
      fillColor: "#9AA3AD",
      fillOpacity: 1,
    }).addTo(map);
  }
  map.setView(point, 16);
  locationStatus.classList.add("is-selected");
  locationText.textContent = "場所を選びました（地図を押すと変更）";
  errorMessages.location.textContent = "";
  locationStatus.removeAttribute("aria-invalid");
}

function showError(name, element, message) {
  errorMessages[name].textContent = message;
  element.setAttribute("aria-invalid", "true");
}

function clearError(name, element) {
  errorMessages[name].textContent = "";
  element.removeAttribute("aria-invalid");
}

async function loadPost() {
  if (!postId) {
    showStatus("投稿が見つかりません。");
    return;
  }
  if (!supabaseClient) {
    showStatus("投稿を読み込めません。DBの接続設定を確認してください。");
    return;
  }

  try {
    const user = await getCurrentUser();
    if (!user) {
      showStatus("ログイン状態を確認できません。ログインし直してください。");
      return;
    }

    const { data: post, error } = await supabaseClient
      .from("posts")
      .select("id, user_id, title, description, danger_level, latitude, longitude, image_url")
      .eq("id", postId)
      .maybeSingle();

    if (error) {
      console.error("投稿の読み込みに失敗しました", error);
      showStatus("投稿を読み込めませんでした。時間をおいて、もう一度お試しください。");
      return;
    }
    if (!post || post.user_id !== user.id) {
      showStatus("この投稿は編集できません。");
      return;
    }

    originalPost = post;
    form.elements.title.value = post.title || "";
    form.elements.content.value = post.description || "";
    const dangerRadio = form.querySelector(`input[name="danger-level"][value="${post.danger_level}"]`);
    if (dangerRadio) dangerRadio.checked = true;
    if (post.latitude != null && post.longitude != null) {
      setLocation(post.latitude, post.longitude);
    }
    if (post.image_url) {
      currentImage.src = post.image_url;
      imageGroup.hidden = false;
    }
    document.getElementById("back-to-post").href = `post.html?id=${encodeURIComponent(post.id)}`;
    form.hidden = false;
    status.hidden = true;
  } catch (error) {
    console.error("投稿の読み込みに失敗しました", error);
    showStatus("投稿を読み込めませんでした。通信状態を確認して、もう一度お試しください。");
  }
}

form.elements.title.addEventListener("input", () => clearError("title", form.elements.title));
form.elements.content.addEventListener("input", () => clearError("content", form.elements.content));
form.querySelectorAll('input[name="danger-level"]').forEach((radio) => {
  radio.addEventListener("change", () => clearError("danger", form.querySelector(".danger-level-selector")));
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  saveError.textContent = "";
  if (saveButton.disabled || !originalPost) return;

  const title = form.elements.title.value.trim();
  const description = form.elements.content.value.trim();
  const dangerLevel = form.querySelector('input[name="danger-level"]:checked');
  const latitude = Number(form.elements.latitude.value);
  const longitude = Number(form.elements.longitude.value);
  const locationValid = form.elements.latitude.value !== "" && form.elements.longitude.value !== ""
    && Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;

  clearError("title", form.elements.title);
  clearError("content", form.elements.content);
  clearError("location", locationStatus);
  clearError("danger", form.querySelector(".danger-level-selector"));
  const invalid = [];
  if (!title) {
    showError("title", form.elements.title, "タイトルを入力してください。");
    invalid.push(form.elements.title);
  } else if (title.length > 50) {
    showError("title", form.elements.title, "タイトルは50文字以内で入力してください。");
    invalid.push(form.elements.title);
  }
  if (!locationValid) {
    showError("location", locationStatus, "地図を押して場所を選択してください。");
    invalid.push(locationStatus);
  }
  if (!description) {
    showError("content", form.elements.content, "危険情報を入力してください。");
    invalid.push(form.elements.content);
  }
  if (!dangerLevel) {
    showError("danger", form.querySelector(".danger-level-selector"), "危険度を選択してください。");
    invalid.push(form.querySelector('input[name="danger-level"]'));
  }
  if (invalid.length) {
    invalid[0].focus();
    return;
  }

  saveButton.disabled = true;
  const originalButtonText = saveButton.textContent;
  saveButton.textContent = "保存中…";
  try {
    const user = await getCurrentUser();
    if (!user || user.id !== originalPost.user_id) {
      saveError.textContent = "この投稿は編集できません。ログイン状態を確認してください。";
      return;
    }
    const { error } = await supabaseClient
      .from("posts")
      .update({
        title,
        description,
        danger_level: dangerLevel.value,
        latitude,
        longitude,
      })
      .eq("id", originalPost.id)
      .eq("user_id", user.id);

    if (error) {
      console.error("投稿の更新に失敗しました", error);
      saveError.textContent = "投稿を保存できませんでした。時間をおいて、もう一度お試しください。";
      return;
    }
    location.href = `post.html?id=${encodeURIComponent(originalPost.id)}`;
  } catch (error) {
    console.error("投稿の更新に失敗しました", error);
    saveError.textContent = "投稿を保存できませんでした。通信状態を確認して、もう一度お試しください。";
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = originalButtonText;
  }
});

loadPost();
