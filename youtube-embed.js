/* ページ内のYouTubeリンクを、その場のプレーヤーで開くスクリプト
 * 使い方: <script src="youtube-embed.js" defer></script>
 * 除外したいリンク: <a href="..." data-no-embed>
 */
(() => {
  const ID = /^[\w-]{11}$/;

  // "90" / "1m30s" / "1h2m3s" を秒に変換
  function toSeconds(t) {
    if (!t) return 0;
    if (/^\d+s?$/.test(t)) return parseInt(t, 10);
    const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0;
  }

  function parse(url) {
    let u;
    try { u = new URL(url, location.href); } catch { return null; }
    const host = u.hostname.replace(/^(www\.|m\.|music\.)/, "");
    const [first, second] = u.pathname.split("/").filter(Boolean);
    let id = null;

    if (host === "youtu.be") id = first;
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (first === "watch") id = u.searchParams.get("v");
      else if (["shorts", "live", "embed"].includes(first)) id = second;
    }
    if (!id || !ID.test(id)) return null;

    return {
      id,
      start: toSeconds(u.searchParams.get("t") || u.searchParams.get("start")),
      vertical: first === "shorts",
      original: u.href
    };
  }

  let dialog, frameBox, external;

  function build() {
    const style = document.createElement("style");
    style.textContent = `
      .yte{border:0;padding:0;background:#000;color:#fff;width:min(960px,94vw);max-width:none;border-radius:8px}
      .yte::backdrop{background:rgba(0,0,0,.8)}
      .yte.v{width:min(400px,94vw,48vh)}
      .yte iframe{display:block;width:100%;aspect-ratio:16/9;border:0}
      .yte.v iframe{aspect-ratio:9/16}
      .yte-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 12px;font:14px sans-serif}
      .yte-bar a{color:#fff}
      .yte-bar button{background:none;border:1px solid #777;border-radius:4px;color:#fff;padding:6px 12px;cursor:pointer}`;
    document.head.append(style);

    dialog = document.createElement("dialog");
    dialog.className = "yte";
    dialog.setAttribute("aria-label", "動画プレーヤー");
    dialog.innerHTML = `<div></div><div class="yte-bar">
      <a target="_blank" rel="noopener" data-no-embed>YouTubeで開く</a>
      <button type="button">閉じる</button></div>`;
    document.body.append(dialog);

    frameBox = dialog.firstElementChild;
    external = dialog.querySelector("a");
    dialog.querySelector("button").onclick = () => dialog.close();
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
    // 閉じたらiframeを消して再生を止める
    dialog.addEventListener("close", () => frameBox.replaceChildren());
  }

  function open(url) {
    const video = parse(url);
    if (!video) return false;
    if (!dialog) build();

    const frame = document.createElement("iframe");
    frame.title = "YouTube動画";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin"; // エラー153対策
    frame.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0&playsinline=1&start=${video.start}`;

    frameBox.replaceChildren(frame);
    external.href = video.original;
    dialog.classList.toggle("v", video.vertical);
    if (!dialog.open) dialog.showModal();
    return true;
  }

  // 後から追加されたリンクにも効くように、document全体で受ける
  document.addEventListener("click", e => {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.hasAttribute("data-no-embed")) return;
    if (open(a.href)) e.preventDefault();
  });

  window.YTPlayer = { open, parse };
})();
