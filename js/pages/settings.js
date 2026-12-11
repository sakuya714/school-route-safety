// 設定ページ：表示名とアイコンを profiles に保存する。
const displayNameForm = document.getElementById("display-name-form");
const displayNameInput = document.getElementById("display-name");
const displayNameError = document.getElementById("display-name-error");
const settingsStatus = document.getElementById("settings-status");
const saveDisplayNameButton = document.getElementById("save-display-name");

const avatarForm = document.getElementById("avatar-form");
const avatarFileInput = document.getElementById("avatar-file");
const avatarPreview = document.getElementById("avatar-preview");
const avatarError = document.getElementById("avatar-error");
const avatarStatus = document.getElementById("avatar-status");
const saveAvatarButton = document.getElementById("save-avatar");
const MAX_DISPLAY_NAME_LENGTH = 30;
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];
let selectedAvatar = null;
let avatarPreviewUrl = null;
let currentAvatarUrl = null;

function showStatus(element, message, isError = false) {
  element.textContent = message;
  element.hidden = false;
  element.classList.toggle("is-error", isError);
}

function clearDisplayNameError() {
  displayNameError.textContent = "";
  displayNameInput.removeAttribute("aria-invalid");
}

function clearAvatarError() {
  avatarError.textContent = "";
  avatarFileInput.removeAttribute("aria-invalid");
}

function showCurrentAvatar(url) {
  avatarPreview.replaceChildren();
  if (!url) {
    avatarPreview.innerHTML = '<svg class="settings-avatar-fallback" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" fill="currentColor"/></svg>';
    return;
  }
  const image = document.createElement("img");
  image.className = "settings-avatar-image";
  image.src = url;
  image.alt = "";
  // 画像が読めないときは人のマークに戻す
  image.addEventListener("error", () => {
    showCurrentAvatar(null);
  }, { once: true });
  avatarPreview.append(image);
}

displayNameInput.addEventListener("input", clearDisplayNameError);

async function loadProfile() {
  if (!supabaseClient) {
    showStatus(settingsStatus, "設定を読み込めません。DBの接続設定を確認してください。", true);
    return;
  }

  const user = await requireLogin();
  if (!user) return;

  try {
    const { data: profile, error } = await supabaseClient
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("プロフィールの読み込みに失敗しました", error);
      showStatus(settingsStatus, "プロフィールを読み込めませんでした。時間をおいて再読み込みしてください。", true);
      return;
    }

    displayNameInput.value = profile?.display_name || "";
    currentAvatarUrl = profile?.avatar_url || null;
    showCurrentAvatar(currentAvatarUrl);
  } catch (error) {
    console.error("プロフィールの読み込みに失敗しました", error);
    showStatus(settingsStatus, "プロフィールを読み込めませんでした。通信状態を確認してください。", true);
  }
}

displayNameForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearDisplayNameError();
  settingsStatus.hidden = true;

  const displayName = displayNameInput.value.trim();
  if (!displayName) {
    displayNameError.textContent = "表示名を入力してください。";
    displayNameInput.setAttribute("aria-invalid", "true");
    displayNameInput.focus();
    return;
  }
  if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
    displayNameError.textContent = `表示名は${MAX_DISPLAY_NAME_LENGTH}文字以内で入力してください。`;
    displayNameInput.setAttribute("aria-invalid", "true");
    displayNameInput.focus();
    return;
  }
  if (!supabaseClient) {
    showStatus(settingsStatus, "変更を保存できません。DBの接続設定を確認してください。", true);
    return;
  }

  saveDisplayNameButton.disabled = true;
  const originalButtonText = saveDisplayNameButton.textContent;
  saveDisplayNameButton.textContent = "保存中…";

  try {
    const user = await getCurrentUser();
    if (!user) {
      showStatus(settingsStatus, "ログイン状態を確認できません。ログインし直してください。", true);
      return;
    }

    const { data, error } = await supabaseClient
      .from("profiles")
      .update({ display_name: displayName })
      .eq("id", user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("表示名の保存に失敗しました", error);
      showStatus(settingsStatus, "表示名を保存できませんでした。時間をおいて、もう一度お試しください。", true);
      return;
    }
    if (!data) {
      showStatus(settingsStatus, "プロフィールが見つかりません。ページを再読み込みしてからお試しください。", true);
      return;
    }

    displayNameInput.value = displayName;
    showStatus(settingsStatus, "表示名を保存しました。マイページにも反映されています。");
  } catch (error) {
    console.error("表示名の保存に失敗しました", error);
    showStatus(settingsStatus, "表示名を保存できませんでした。通信状態を確認して、もう一度お試しください。", true);
  } finally {
    saveDisplayNameButton.disabled = false;
    saveDisplayNameButton.textContent = originalButtonText;
  }
});

avatarFileInput.addEventListener("change", () => {
  selectedAvatar = null;
  saveAvatarButton.disabled = true;
  clearAvatarError();
  avatarStatus.hidden = true;

  if (avatarPreviewUrl) {
    URL.revokeObjectURL(avatarPreviewUrl);
    avatarPreviewUrl = null;
  }

  const file = avatarFileInput.files && avatarFileInput.files[0];
  if (!file) {
    showCurrentAvatar(currentAvatarUrl);
    return;
  }
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    avatarError.textContent = "JPEG・PNG・WebP形式の画像だけ選択できます。";
    avatarFileInput.setAttribute("aria-invalid", "true");
    avatarFileInput.value = "";
    showCurrentAvatar(currentAvatarUrl);
    return;
  }
  if (file.size > MAX_AVATAR_SIZE) {
    avatarError.textContent = "アイコンは5MB以下にしてください。";
    avatarFileInput.setAttribute("aria-invalid", "true");
    avatarFileInput.value = "";
    showCurrentAvatar(currentAvatarUrl);
    return;
  }

  selectedAvatar = file;
  avatarPreviewUrl = URL.createObjectURL(file);
  showCurrentAvatar(avatarPreviewUrl);
  saveAvatarButton.disabled = false;
});

avatarForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearAvatarError();
  avatarStatus.hidden = true;

  if (!selectedAvatar) {
    avatarError.textContent = "アイコン画像を選択してください。";
    avatarFileInput.setAttribute("aria-invalid", "true");
    return;
  }
  if (!supabaseClient) {
    showStatus(avatarStatus, "アイコンを保存できません。DBの接続設定を確認してください。", true);
    return;
  }

  saveAvatarButton.disabled = true;
  const originalButtonText = saveAvatarButton.textContent;
  saveAvatarButton.textContent = "保存中…";

  try {
    const user = await getCurrentUser();
    if (!user) {
      showStatus(avatarStatus, "ログイン状態を確認できません。ログインし直してください。", true);
      return;
    }

    const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    const id = typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const path = `${user.id}/${id}.${extensions[selectedAvatar.type]}`;

    const { error: uploadError } = await supabaseClient.storage
      .from("avatars")
      .upload(path, selectedAvatar, {
        contentType: selectedAvatar.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("アイコンのアップロードに失敗しました", uploadError);
      showStatus(avatarStatus, "アイコンをアップロードできませんでした。ストレージ設定を確認してください。", true);
      return;
    }

    const { data: urlData } = supabaseClient.storage
      .from("avatars")
      .getPublicUrl(path);
    const avatarUrl = urlData.publicUrl;

    const { data: profile, error: updateError } = await supabaseClient
      .from("profiles")
      .update({ avatar_url: avatarUrl })
      .eq("id", user.id)
      .select("id")
      .maybeSingle();

    if (updateError || !profile) {
      await supabaseClient.storage.from("avatars").remove([path]);
      console.error("アイコンURLの保存に失敗しました", updateError);
      showStatus(avatarStatus, "アイコンを保存できませんでした。時間をおいて、もう一度お試しください。", true);
      return;
    }

    currentAvatarUrl = avatarUrl;
    selectedAvatar = null;
    avatarFileInput.value = "";
    showCurrentAvatar(currentAvatarUrl);
    showStatus(avatarStatus, "アイコンを保存しました。マイページにも反映されています。");
  } catch (error) {
    console.error("アイコンの保存に失敗しました", error);
    showStatus(avatarStatus, "アイコンを保存できませんでした。通信状態を確認して、もう一度お試しください。", true);
  } finally {
    saveAvatarButton.disabled = !selectedAvatar;
    saveAvatarButton.textContent = originalButtonText;
  }
});

window.addEventListener("beforeunload", () => {
  if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
});

loadProfile();
