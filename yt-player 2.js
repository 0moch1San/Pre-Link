(() => {
  // YouTubeのURL(または11文字の動画ID)から、IDと開始秒を取り出す
  function parse(text) {
    text = text.trim();
    const ok = id => /^[\w-]{11}$/.test(id || "");
    if (ok(text)) return { id: text, start: 0 };
    let u;
    try { u = new URL(/^https?:\/\//i.test(text) ? text : "https://" + text); }
    catch { return null; }
    const host = u.hostname.replace(/^(www|m|music)\./, "");
    const path = u.pathname.split("/").filter(Boolean);
    let id;
    if (host === "youtu.be") id = path[0];
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      id = u.searchParams.get("v") ||
        (["shorts", "embed", "live"].includes(path[0]) ? path[1] : null);
    }
    if (!ok(id)) return null;
    const t = u.searchParams.get("t") || u.searchParams.get("start") || "";
    const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) || [];
    const start = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
    return { id, start };
  }

  function mount(root) {
    root.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <input aria-label="YouTubeのリンク" placeholder="YouTubeのリンクを貼り付け"
          style="flex:1;min-width:200px;padding:10px;font:inherit">
        <button type="button" style="padding:10px 18px;font:inherit">再生する</button>
      </div>
      <p role="status"></p>
      <div></div>`;
    const [form, status, box] = root.children;
    const play = () => {
      const v = parse(form.querySelector("input").value);
      box.innerHTML = "";
      if (!v) { status.textContent = "動画のリンクを読み取れません。URL全体を貼り付けてください。"; return; }
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${v.id}?start=${v.start}`;
      f.title = "YouTube動画プレーヤー";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.style.cssText = "width:100%;aspect-ratio:16/9;border:0";
      box.append(f);
      status.innerHTML = `再生できない場合は <a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${v.id}&t=${v.start}s">YouTubeで開く</a>`;
    };
    form.querySelector("button").addEventListener("click", play);
    form.querySelector("input").addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.isComposing) play();
    });
  }

  document.querySelectorAll("[data-yt-player]").forEach(mount);
})();
