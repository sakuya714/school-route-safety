// 設定ページ：ログイン中のユーザーの表示名を読み込み、profiles に保存する。
const displayNameForm = document.getElementById("display-name-form");
const displayNameInput = document.getElementById("display-name");
const displayNameError = document.getElementById("display-name-error");
const settingsStatus = document.getElementById("settings-status");
const saveDisplayNameButton = document.getElementById("save-display-name");
const MAX_DISPLAY_NAME_LENGTH = 30;

function showSettingsStatus(message, isError = false) {
  settingsStatus.textContent = message;
  settingsStatus.hidden = false;
  settingsStatus.classList.toggle("is-error", isError);
}

function clearDisplayNameError() {
  displayNameError.textContent = "";
  displayNameInput.removeAttribute("aria-invalid");
}

displayNameInput.addEventListener("input", clearDisplayNameError);

async function loadDisplayName() {
  if (!supabaseClient) {
    showSettingsStatus("設定を読み込めません。DBの接続設定を確認してください。", true);
    return;
  }

  const user = await requireLogin();
  if (!user) return;

  try {
    const { data: profile, error } = await supabaseClient
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("表示名の読み込みに失敗しました", error);
      showSettingsStatus("表示名を読み込めませんでした。時間をおいて再読み込みしてください。", true);
      return;
    }

    displayNameInput.value = profile?.display_name || "";
  } catch (error) {
    console.error("表示名の読み込みに失敗しました", error);
    showSettingsStatus("表示名を読み込めませんでした。通信状態を確認してください。", true);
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
    showSettingsStatus("変更を保存できません。DBの接続設定を確認してください。", true);
    return;
  }

  saveDisplayNameButton.disabled = true;
  const originalButtonText = saveDisplayNameButton.textContent;
  saveDisplayNameButton.textContent = "保存中…";

  try {
    const user = await getCurrentUser();
    if (!user) {
      showSettingsStatus("ログイン状態を確認できません。ログインし直してください。", true);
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
      showSettingsStatus("表示名を保存できませんでした。時間をおいて、もう一度お試しください。", true);
      return;
    }
    if (!data) {
      showSettingsStatus("プロフィールが見つかりません。ページを再読み込みしてからお試しください。", true);
      return;
    }

    displayNameInput.value = displayName;
    showSettingsStatus("表示名を保存しました。マイページにも反映されています。");
  } catch (error) {
    console.error("表示名の保存に失敗しました", error);
    showSettingsStatus("表示名を保存できませんでした。通信状態を確認して、もう一度お試しください。", true);
  } finally {
    saveDisplayNameButton.disabled = false;
    saveDisplayNameButton.textContent = originalButtonText;
  }
});

loadDisplayName();
