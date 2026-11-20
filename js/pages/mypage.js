// マイページ（mypage.html）のプロフィール表示。

const mypageName = document.getElementById("mypage-name");
const mypageAvatar = document.getElementById("mypage-avatar");
const mypageStatus = document.getElementById("mypage-status");

function showProfileStatus(message) {
  mypageStatus.textContent = message;
  mypageStatus.hidden = false;
}

async function loadMyProfile() {
  if (!supabaseClient) {
    mypageName.textContent = "名前未設定";
    showProfileStatus("プロフィールを読み込めませんでした。DBの接続設定を確認してください。");
    return;
  }

  const user = await requireLogin();
  if (!user) {
    return;
  }

  try {
    const { data: profile, error } = await supabaseClient
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("プロフィールの読み込みに失敗しました", error);
      mypageName.textContent = "名前未設定";
      showProfileStatus("プロフィールを読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
      return;
    }

    mypageName.textContent = profile?.display_name?.trim() || "名前未設定";

    if (profile?.avatar_url) {
      const fallback = mypageAvatar.firstElementChild; // 人のマーク
      const avatar = document.createElement("img");
      avatar.className = "mypage-avatar-image";
      avatar.src = profile.avatar_url;
      avatar.alt = "";
      // 画像が読めなかったら、人のマークに戻す
      avatar.addEventListener("error", () => {
        mypageAvatar.replaceChildren(fallback);
      });
      mypageAvatar.replaceChildren(avatar);
    }

    mypageStatus.hidden = true;
  } catch (error) {
    console.error("プロフィールの読み込みに失敗しました", error);
    mypageName.textContent = "名前未設定";
    showProfileStatus("プロフィールを読み込めませんでした。時間をおいて、ページを再読み込みしてください。");
  }
}

loadMyProfile();
