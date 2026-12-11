// Supabase につなぐ準備と、ログイン状態を調べる関数。
// すべてのページで読み込む（読み込む順番は各HTMLの末尾を参照）。

// --- 接続 ---------------------------------------------------------------
// supabaseClient を使って DB・ログイン・画像を操作する。
//   例）const { data, error } = await supabaseClient.from("posts").select("*");
// config.js が空のときは null になる（その場合はログインしていない扱い）。
const supabaseClient =
  SUPABASE_URL && SUPABASE_KEY
    ? supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;

if (!supabaseClient) {
  console.warn("js/config.js に Supabase の URL とキーが入っていません。");
}

// --- いまログインしているユーザーを取り出す --------------------------------
// ログイン中ならユーザー情報、未ログインなら null を返す。
//   例）const user = await getCurrentUser();
//       if (user) { console.log(user.email); }
async function getCurrentUser() {
  if (!supabaseClient) {
    return null;
  }
  const { data } = await supabaseClient.auth.getSession();
  return data.session ? data.session.user : null;
}

// --- ログアウトする ---------------------------------------------------------
// ログアウトしてメインマップに戻る（要件定義書 FR-03）。
//   例）<button onclick="logout()">ログアウト</button>
async function logout() {
  if (supabaseClient) {
    await supabaseClient.auth.signOut();
  }
  location.href = "index.html";
}

// --- ログインが必要なページの先頭で呼ぶ -----------------------------------
// 未ログインなら login.html に移動させる。ログイン後に戻ってこられるよう、
// 元のページを ?next= に付けておく（戻す処理は getNextPage()。ログイン・新規登録のあとに使う）。
//   例）<script>requireLogin();</script>
//
// ※ これは「画面の出し分け」。他人の投稿を編集できないようにする本当の守りは
//    Supabase の RLS（DB側の設定）でやる。
async function requireLogin() {
  // config.js がまだ空のあいだは、画面を確認できるように飛ばさない
  if (!supabaseClient) {
    console.warn("Supabase 未設定のため、ログインチェックをスキップしました。");
    return null;
  }

  const user = await getCurrentUser();
  if (!user) {
    const here = location.pathname.split("/").pop() + location.search;
    location.href = "login.html?next=" + encodeURIComponent(here);
  }
  return user;
}

// --- ログイン・新規登録のあとに戻るページ ------------------------------------
// URL の ?next= を見て、戻り先のページ名を返す（無いときは index.html）。
//   例）location.href = getNextPage();
// よそのサイト（http〜・//〜）に飛ばされないように、このアプリの .html ページだけを許す。
//   OK：mypage.html／post-edit.html?id=123　　NG：https://example.com／//example.com
function getNextPage() {
  const next = new URLSearchParams(location.search).get("next");
  if (next && /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(next)) {
    return next;
  }
  return "index.html";
}

// --- ログイン・登録のエラーを日本語の文にする ----------------------------------
// Supabase Auth のエラー（英語）を、画面に出す日本語の文に直す。
//   例）const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
//       if (error) message.textContent = getAuthErrorMessage(error);
const AUTH_ERROR_MESSAGES = {
  invalid_credentials: "メールアドレスかパスワードが違います。",
  email_not_confirmed: "メールアドレスの確認がまだです。届いたメールのリンクを押してから、もう一度ログインしてください。",
  user_already_exists: "このメールアドレスはすでに登録されています。ログインしてください。",
  email_exists: "このメールアドレスはすでに使われています。",
  weak_password: "パスワードが短すぎるか、簡単すぎます。8文字以上で、推測されにくいものにしてください。",
  same_password: "今と同じパスワードです。別のパスワードを入力してください。",
  email_address_invalid: "このメールアドレスは使えません。別のメールアドレスを入力してください。",
  validation_failed: "入力の形が正しくありません。メールアドレスを確かめてください。",
  over_email_send_rate_limit: "メールの送信が多すぎます。しばらく待ってから、もう一度お試しください。",
  over_request_rate_limit: "操作が多すぎます。しばらく待ってから、もう一度お試しください。",
  signup_disabled: "いまは新規登録を受け付けていません。",
};

function getAuthErrorMessage(error) {
  if (error && AUTH_ERROR_MESSAGES[error.code]) {
    return AUTH_ERROR_MESSAGES[error.code];
  }
  // 通信できなかったとき（Wi-Fi が切れているなど）
  if (error && error.name === "AuthRetryableFetchError") {
    return "通信できませんでした。インターネットの接続を確かめて、もう一度お試しください。";
  }
  return "うまくいきませんでした。時間をおいて、もう一度お試しください。";
}

