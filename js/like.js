// 投稿詳細のいいねボタン（Issue #30）。
// post.html とマップカードで共通の createLikeButton(postId) を使う。

async function getLikeCount(postId) {
  if (!supabaseClient) return 0;
  const { count, error } = await supabaseClient
    .from("likes")
    .select("id", { count: "exact", head: true })
    .eq("post_id", postId);
  return error ? 0 : (count || 0);
}

async function createLikeButton(postId) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "like-button";

  let count = await getLikeCount(postId);
  let liked = false;

  if (supabaseClient) {
    const user = await getCurrentUser();
    if (user) {
      const { data, error } = await supabaseClient
        .from("likes")
        .select("id")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .maybeSingle();
      liked = !error && !!data;
    }
  }

  function render() {
    button.classList.toggle("is-liked", liked);
    button.setAttribute("aria-pressed", liked ? "true" : "false");
    button.setAttribute("aria-label", liked ? "いいねを解除する" : "いいねする");
    button.textContent = `♡ いいね ${count}`;
  }

  render();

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

    button.disabled = true;
    try {
      if (liked) {
        const { error } = await supabaseClient
          .from("likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        if (error) throw error;
        liked = false;
        count = Math.max(0, count - 1);
      } else {
        const { error } = await supabaseClient
          .from("likes")
          .insert({ post_id: postId, user_id: user.id });
        if (error) throw error;
        liked = true;
        count += 1;
      }
      render();
    } catch (error) {
      console.error("いいねの更新に失敗しました", error);
      button.setAttribute("aria-label", "いいねを更新できませんでした");
    } finally {
      button.disabled = false;
    }
  });

  return button;
}
