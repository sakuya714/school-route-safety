// 通報ボタンと理由選択（Issue #32）。post.html とマップカードの共通処理。

async function createReportButton(postId) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "report-button";
  button.textContent = "通報";

  const dialog = document.createElement("dialog");
  dialog.className = "report-dialog";

  const form = document.createElement("form");
  form.className = "report-form";
  form.method = "dialog";

  const heading = document.createElement("h3");
  heading.textContent = "通報理由を選ぶ";

  const reasons = [
    ["trick", "いたずら"],
    ["misinformation", "誤情報"],
    ["inappropriate_image", "不適切な画像"],
    ["unrelated", "関係のない投稿"],
    ["other", "その他"],
  ];

  const fieldset = document.createElement("fieldset");
  fieldset.className = "report-reasons";
  reasons.forEach(([value, labelText], index) => {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "reason";
    radio.value = value;
    radio.required = true;
    if (index === 0) radio.checked = true;
    const text = document.createElement("span");
    text.textContent = labelText;
    label.append(radio, text);
    fieldset.append(label);
  });

  const status = document.createElement("p");
  status.className = "report-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  const actions = document.createElement("div");
  actions.className = "report-dialog-actions";

  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "report-cancel";
  cancel.textContent = "キャンセル";

  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "report-submit";
  submit.textContent = "送る";

  cancel.addEventListener("click", () => dialog.close());
  actions.append(cancel, submit);
  form.append(heading, fieldset, status, actions);
  dialog.append(form);
  // 画面に出すのはボタンを押したときだけ。閉じたら取り除く（カードを開き直すたびに増えないように）
  dialog.addEventListener("close", () => dialog.remove());

  button.addEventListener("click", async () => {
    if (!supabaseClient) {
      location.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search);
      return;
    }

    const user = await getCurrentUser();
    if (!user) {
      location.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search);
      return;
    }

    status.textContent = "";
    status.classList.remove("is-success");
    document.body.append(dialog);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const selected = form.querySelector('input[name="reason"]:checked');
    if (!selected) {
      status.textContent = "通報理由を選んでください";
      return;
    }

    submit.disabled = true;
    try {
      const user = await getCurrentUser();
      if (!user) {
        dialog.close();
        location.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search);
        return;
      }

      const { error } = await supabaseClient
        .from("reports")
        .insert({ post_id: postId, user_id: user.id, reason: selected.value });

      // 同じ投稿を2回通報したとき（user_id + post_id が重複）は、通報済みとして扱う
      if (error && error.code !== "23505") throw error;

      status.textContent = error ? "この投稿はすでに通報しています" : "通報しました";
      status.classList.add("is-success");
      button.textContent = "通報済み";
      button.disabled = true;
      submit.textContent = "送信済み";
      setTimeout(() => dialog.close(), 900);
    } catch (error) {
      console.error("通報に失敗しました", error);
      status.textContent = "通報できませんでした。時間をおいて、もう一度お試しください。";
    } finally {
      submit.disabled = false;
    }
  });

  return button;
}
