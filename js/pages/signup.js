// 新規登録ページ（signup.html）の動き。
// 表示名・メールアドレス・パスワードで Supabase Auth にユーザーを作る。
// 表示名は options.data.display_name で渡し、DB のトリガーが profiles に1行作る（Issue #7）。
// （要件定義書 9.2・FR-01、Issue #10）

const signupForm = document.getElementById("signup-form");
const signupName = document.getElementById("signup-name");
const signupEmail = document.getElementById("signup-email");
const signupPassword = document.getElementById("signup-password");
const signupSubmit = document.getElementById("signup-submit");
const signupMessage = document.getElementById("signup-message");
const MAX_DISPLAY_NAME_LENGTH = 30; // 設定ページ（js/pages/settings.js）と同じ
const MIN_PASSWORD_LENGTH = 8;

// ログインへのリンクにも ?next= を引き継ぐ
document.getElementById("to-login").href = "login.html" + location.search;

// フォーム全体のお知らせを出す（isError が true なら赤字）
function showSignupMessage(message, isError) {
  signupMessage.textContent = message;
  signupMessage.classList.toggle("is-error", isError);
  signupMessage.hidden = false;
}

// 入力欄の下にエラーを出す。message が空なら消す
function setFieldError(input, message) {
  document.getElementById(input.id + "-error").textContent = message;
  if (message) {
    input.setAttribute("aria-invalid", "true");
  } else {
    input.removeAttribute("aria-invalid");
  }
}

// 入力をチェックする。問題が無ければ true（上の欄から順に見る）
function validateSignup() {
  [signupName, signupEmail, signupPassword].forEach((input) => setFieldError(input, ""));
  const name = signupName.value.trim();
  let firstInvalid = null;

  if (!name) {
    setFieldError(signupName, "表示名を入力してください。");
    firstInvalid = firstInvalid || signupName;
  } else if (name.length > MAX_DISPLAY_NAME_LENGTH) {
    setFieldError(signupName, `表示名は${MAX_DISPLAY_NAME_LENGTH}文字以内で入力してください。`);
    firstInvalid = firstInvalid || signupName;
  }

  if (!signupEmail.value.trim()) {
    setFieldError(signupEmail, "メールアドレスを入力してください。");
    firstInvalid = firstInvalid || signupEmail;
  } else if (!signupEmail.checkValidity()) {
    setFieldError(signupEmail, "メールアドレスの形が正しくありません。");
    firstInvalid = firstInvalid || signupEmail;
  }

  if (!signupPassword.value) {
    setFieldError(signupPassword, "パスワードを入力してください。");
    firstInvalid = firstInvalid || signupPassword;
  } else if (signupPassword.value.length < MIN_PASSWORD_LENGTH) {
    setFieldError(signupPassword, `パスワードは${MIN_PASSWORD_LENGTH}文字以上で入力してください。`);
    firstInvalid = firstInvalid || signupPassword;
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return false;
  }
  return true;
}

// 入力し直したら、その欄のエラーを消す
[signupName, signupEmail, signupPassword].forEach((input) => {
  input.addEventListener("input", () => setFieldError(input, ""));
});

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  signupMessage.hidden = true;
  if (signupSubmit.disabled || !validateSignup()) {
    return;
  }
  if (!supabaseClient) {
    showSignupMessage("登録できません。DBの接続設定（js/config.js）を確認してください。", true);
    return;
  }

  // 処理中はボタンを止める（2回押しで2回送らないように）
  signupSubmit.disabled = true;
  signupSubmit.textContent = "登録中…";
  let done = false; // 登録できたら true（ボタンを戻さない）

  try {
    const { data, error } = await supabaseClient.auth.signUp({
      email: signupEmail.value.trim(),
      password: signupPassword.value,
      options: {
        // profiles に入れる表示名（DB のトリガーが使う）
        data: { display_name: signupName.value.trim() },
        // 確認メールのリンクを押したあとに開くページ（ログイン画面）
        emailRedirectTo: new URL("login.html" + location.search, location.href).href,
      },
    });

    if (error) {
      console.error("新規登録に失敗しました", error);
      showSignupMessage(getAuthErrorMessage(error), true);
      return;
    }

    // メールの確認が必要な設定では、登録済みのメールアドレスでもエラーにならず、
    // identities が空のユーザーが返ってくる（他人にメールアドレスの有無を知られないための仕組み）
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      showSignupMessage(getAuthErrorMessage({ code: "user_already_exists" }), true);
      return;
    }

    done = true;
    if (data.session) {
      // メールの確認が不要な設定なら、そのままログインした状態になる → 元のページ（無ければマップ）へ
      location.href = getNextPage();
      return;
    }

    // メールの確認が必要な設定のとき：確認メールのリンクを押してからログインしてもらう
    signupForm.reset();
    signupSubmit.textContent = "確認メールを送りました";
    showSignupMessage(
      "確認メールを送りました。メールに書かれたリンクを押してから、ログインしてください。" +
        "（届かないときは、迷惑メールのフォルダも見てください）",
      false,
    );
  } catch (error) {
    console.error("新規登録に失敗しました", error);
    showSignupMessage("通信できませんでした。インターネットの接続を確かめて、もう一度お試しください。", true);
  } finally {
    if (!done) {
      signupSubmit.disabled = false;
      signupSubmit.textContent = "登録する";
    }
  }
});

// すでにログインしているときは、登録画面を出さずに戻す
async function skipIfLoggedIn() {
  const user = await getCurrentUser();
  if (user) {
    location.replace(getNextPage());
  }
}

skipIfLoggedIn();
