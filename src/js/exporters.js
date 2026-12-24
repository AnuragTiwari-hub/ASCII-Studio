(() => {
  "use strict";

  const AsciiStudio = (window.AsciiStudio = window.AsciiStudio || {});

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getSupportedVideoMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
  }

  function buildStandaloneHtmlPlayer({ title, frames, fps, bgColor, fgColor }) {
    const payload = JSON.stringify({
      title,
      fps,
      bgColor,
      fgColor,
      frames,
    }).replace(/<\/script>/gi, "<\\/script>");

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(title)} — ASCII Player</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{min-height:100vh;background:#080a0d;color:#e6edf3;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;gap:12px}
  .screen{background:${bgColor};color:${fgColor};border:1px solid #26303c;border-radius:10px;padding:12px;max-width:96vw;max-height:78vh;overflow:auto;box-shadow:0 16px 40px rgba(0,0,0,.55)}
  pre{font-family:"Cascadia Mono","JetBrains Mono",Consolas,monospace;font-size:clamp(4px,0.9vw,11px);line-height:1.0;white-space:pre}
  .bar{display:flex;align-items:center;gap:10px;width:min(760px,96vw);background:#10151c;border:1px solid #26303c;border-radius:10px;padding:9px 12px}
  button{background:#1b2430;color:#e6edf3;border:1px solid #32404f;border-radius:7px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer}
  button:hover{border-color:#3ddc84;color:#3ddc84}
  input[type=range]{flex:1;accent-color:#3ddc84}
  .meta{font-family:monospace;font-size:12px;color:#8b98a5;min-width:68px;text-align:right}
</style>
</head>
<body>
  <div class="screen"><pre id="stage"></pre></div>
  <div class="bar">
    <button id="toggleBtn">Pause</button>
    <input id="scrub" type="range" min="0" value="0" />
    <span id="counter" class="meta">0 / 0</span>
  </div>
  <script>
    const DATA = ${payload};
    const stage = document.getElementById("stage");
    const toggleBtn = document.getElementById("toggleBtn");
    const scrub = document.getElementById("scrub");
    const counter = document.getElementById("counter");
    scrub.max = Math.max(0, DATA.frames.length - 1);
    let idx = 0, playing = true, last = 0;
    function show(i){
      idx = Math.max(0, Math.min(DATA.frames.length - 1, i));
      stage.textContent = DATA.frames[idx] || "";
      scrub.value = idx;
      counter.textContent = (idx + 1) + " / " + DATA.frames.length;
    }
    toggleBtn.onclick = () => {
      playing = !playing;
      toggleBtn.textContent = playing ? "Pause" : "Play";
    };
    scrub.oninput = () => show(Number(scrub.value));
    function loop(ts){
      if (playing && ts - last >= 1000 / DATA.fps) {
        last = ts;
        show((idx + 1) % DATA.frames.length);
      }
      requestAnimationFrame(loop);
    }
    show(0);
    requestAnimationFrame(loop);
  </script>
</body>
</html>`;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => {
      if (ch === "&") return "&amp;";
      if (ch === "<") return "&lt;";
      if (ch === ">") return "&gt;";
      if (ch === '"') return "&quot;";
      return "&#39;";
    });
  }

  AsciiStudio.exporters = {
    triggerDownload,
    getSupportedVideoMime,
    buildStandaloneHtmlPlayer,
  };
})();
