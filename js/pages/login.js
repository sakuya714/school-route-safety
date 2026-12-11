// ログインページ（login.html）の動き。
// メールアドレスとパスワードでログインし、?next= のページ（無ければマップ）に戻る。
// （要件定義書 9.1・FR-02、Issue #11・#12）

const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const loginSubmit = document.getElementById("login-submit");
const loginMessage = document.getElementById("login-message");

// 新規登録へのリンクにも ?next= を引き継ぐ（登録したあと、元のページに戻れるように）
document.getElementById("to-signup").href = "signup.html" + location.search;

// フォーム全体のお知らせを出す（isError が true なら赤字）
function showLoginMessage(message, isError) {
  loginMessage.textContent = message;
  loginMessage.classList.toggle("is-error", isError);
  loginMessage.hidden = false;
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

// 入力をチェックする。問題が無ければ true
function validateLogin() {
  setFieldError(loginEmail, "");
  setFieldError(loginPassword, "");

  let firstInvalid = null;
  if (!loginEmail.value.trim()) {
    setFieldError(loginEmail, "メールアドレスを入力してください。");
    firstInvalid = firstInvalid || loginEmail;
  } else if (!loginEmail.checkValidity()) {
    setFieldError(loginEmail, "メールアドレスの形が正しくありません。");
    firstInvalid = firstInvalid || loginEmail;
  }
  if (!loginPassword.value) {
    setFieldError(loginPassword, "パスワードを入力してください。");
    firstInvalid = firstInvalid || loginPassword;
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return false;
  }
  return true;
}

// 入力し直したら、その欄のエラーを消す
[loginEmail, loginPassword].forEach((input) => {
  input.addEventListener("input", () => setFieldError(input, ""));
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginMessage.hidden = true;
  if (loginSubmit.disabled || !validateLogin()) {
    return;
  }
  if (!supabaseClient) {
    showLoginMessage("ログインできません。DBの接続設定（js/config.js）を確認してください。", true);
    return;
  }

  // 処理中はボタンを止める（2回押し防止）
  loginSubmit.disabled = true;
  loginSubmit.textContent = "ログイン中…";
  let moving = false; // ページを移るときは true（ボタンを戻さない）

  try {
    const { error } = await supabaseClient.auth.signInWithPassword({
      email: loginEmail.value.trim(),
      password: loginPassword.value,
    });

    if (error) {
      console.error("ログインに失敗しました", error);
      showLoginMessage(getAuthErrorMessage(error), true);
      loginPassword.value = "";
      loginPassword.focus();
      return;
    }

    // ログインできたら、元のページ（無ければマップ）へ。ボタンは止めたままにする
    moving = true;
    location.href = getNextPage();
  } catch (error) {
    console.error("ログインに失敗しました", error);
    showLoginMessage("通信できませんでした。インターネットの接続を確かめて、もう一度お試しください。", true);
  } finally {
    if (!moving) {
      loginSubmit.disabled = false;
      loginSubmit.textContent = "ログイン";
    }
  }
});

// すでにログインしているときは、ログイン画面を出さずに戻す
async function skipIfLoggedIn() {
  const user = await getCurrentUser();
  if (user) {
    location.replace(getNextPage());
  }
}

skipIfLoggedIn();
