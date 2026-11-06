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
// 元のページを ?next= に付けておく（戻す処理はログイン画面の担当）。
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
