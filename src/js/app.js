(() => {
  "use strict";

  const { CHARSETS, DEFAULTS, LOOK_PRESETS, engine, exporters } = window.AsciiStudio;
  const STORAGE_KEY = "ascii-studio-settings-v2";
  const MAX_TEXT_EXPORT_FRAMES = 450;

  const $ = (id) => document.getElementById(id);

  // DOM Elements
  const videoInput = $("videoInput");
  const uploadTrigger = $("uploadTrigger");
  const demoBtn = $("demoBtn");
  const emptyDemoBtn = $("emptyDemoBtn");
  const webcamBtn = $("webcamBtn");
  const webcamBtnLabel = $("webcamBtnLabel");
  const emptyWebcamBtn = $("emptyWebcamBtn");
  const shortcutsBtn = $("shortcutsBtn");
  const shortcutsModal = $("shortcutsModal");
  const closeShortcutsBtn = $("closeShortcutsBtn");

  const dropZone = $("dropZone");
  const emptyState = $("emptyState");
  const canvasWrap = $("canvasWrap");
  const canvasStack = $("canvasStack");
  const asciiCanvas = $("asciiCanvas");
  const asciiCtx = asciiCanvas.getContext("2d", { alpha: false });
  const compareCanvas = $("compareCanvas");
  const compareCtx = compareCanvas.getContext("2d");
  const splitHandle = $("splitHandle");
  const pipWrap = $("sourcePreviewWrap");
  const pipCanvas = $("pipCanvas");
  const pipCtx = pipCanvas.getContext("2d");
  const liveBadge = $("liveBadge");

  const sampleCanvas = $("sampleCanvas");
  const sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  const demoCanvas = $("demoCanvas");
  const demoCtx = demoCanvas.getContext("2d");
  const video = $("sourceVideo");

  const transportBar = $("transportBar");
  const playPauseBtn = $("playPauseBtn");
  const playIcon = $("playIcon");
  const pauseIcon = $("pauseIcon");
  const restartBtn = $("restartBtn");
  const seekBar = $("seekBar");
  const currentTimeEl = $("currentTime");
  const durationTimeEl = $("durationTime");
  const muteBtn = $("muteBtn");
  const volOnIcon = $("volOnIcon");
  const volOffIcon = $("volOffIcon");
  const speedSelect = $("speedSelect");
  const loopBtn = $("loopBtn");
  const fullscreenBtn = $("fullscreenBtn");
  const fileInfoEl = $("fileInfo");
  const renderStatsEl = $("renderStats");

  const tabBtns = Array.from(document.querySelectorAll(".tab-btn"));
  const tabPanes = Array.from(document.querySelectorAll(".tab-pane"));
  const lookPresetGrid = $("lookPresetGrid");

  const charsetPreset = $("charsetPreset");
  const customChars = $("customChars");
  const colorMode = $("colorMode");
  const bgColorPicker = $("bgColorPicker");
  const bgColorHex = $("bgColorHex");
  const viewModeBtns = Array.from(document.querySelectorAll("[data-view]"));
  const invertToggle = $("invertToggle");
  const boldToggle = $("boldToggle");
  const scanlinesToggle = $("scanlinesToggle");
  const glowToggle = $("glowToggle");

  const colsSlider = $("colsSlider");
  const colsVal = $("colsVal");
  const fontSlider = $("fontSlider");
  const fontVal = $("fontVal");
  const fpsSlider = $("fpsSlider");
  const fpsVal = $("fpsVal");
  const brightnessSlider = $("brightnessSlider");
  const brightnessVal = $("brightnessVal");
  const contrastSlider = $("contrastSlider");
  const contrastVal = $("contrastVal");
  const gammaSlider = $("gammaSlider");
  const gammaVal = $("gammaVal");
  const saturationSlider = $("saturationSlider");
  const saturationVal = $("saturationVal");
  const ditherSelect = $("ditherSelect");
  const edgeModeSelect = $("edgeModeSelect");
  const edgeThresholdSlider = $("edgeThresholdSlider");
  const edgeThresholdVal = $("edgeThresholdVal");
  const edgeThresholdField = $("edgeThresholdField");

  const exportVideoBtn = $("exportVideoBtn");
  const exportHtmlBtn = $("exportHtmlBtn");
  const exportTextLogBtn = $("exportTextLogBtn");
  const downloadPngBtn = $("downloadPngBtn");
  const downloadTxtBtn = $("downloadTxtBtn");
  const copyTxtBtn = $("copyTxtBtn");
  const resetBtn = $("resetBtn");

  const exportBanner = $("exportBanner");
  const exportBannerText = $("exportBannerText");
  const exportProgressBar = $("exportProgressBar");
  const cancelExportBtn = $("cancelExportBtn");
  const toastEl = $("toast");

  // Application State
  let config = loadSavedConfig();
  let activeLookId = "truecolor";
  let mode = "none"; // "none" | "video" | "demo" | "webcam"
  let objectUrl = null;
  let webcamStream = null;
  let sourceName = "ascii-output";
  let isLooping = true;
  let demoPlaying = false;
  let demoTime = 0;
  let splitRatio = 0.5;
  let draggingSplit = false;
  let isSeeking = false;
  let lastFrameTs = 0;
  let lastRenderTs = 0;
  let fpsSamples = [];
  let currentCols = 0;
  let currentRows = 0;
  let lastAsciiText = "";
  let rafId = null;

  // Export State
  let exportKind = null; // null | "video" | "txt" | "html"
  let mediaRecorder = null;
  let recordedChunks = [];
  let recordedStream = null;
  let exportFrames = [];
  let exportAborted = false;
  let demoExportTimer = null;

  function loadSavedConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULTS };
      return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULTS };
    }
  }

  function saveConfig() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore quota / privacy mode errors
    }
  }

  function init() {
    renderLookPresets();
    syncControlsFromConfig();
    updateViewModeUi();
    updateGlowClass();
    bindEvents();
    video.loop = isLooping;
    loopBtn.classList.toggle("active", isLooping);
    rafId = requestAnimationFrame(tick);
  }

  function renderLookPresets() {
    lookPresetGrid.innerHTML = "";
    LOOK_PRESETS.forEach((preset) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-card";
      btn.dataset.lookId = preset.id;
      btn.innerHTML = `<span class="preset-swatch" style="background:${preset.swatch}"></span><span>${preset.name}</span>`;
      btn.addEventListener("click", () => applyLookPreset(preset));
      lookPresetGrid.appendChild(btn);
    });
  }

  function applyLookPreset(preset) {
    activeLookId = preset.id;
    config = { ...config, ...preset.config };
    syncControlsFromConfig();
    updateGlowClass();
    saveConfig();
    renderCurrentFrame(false);
    showToast(`Applied look: ${preset.name}`);
  }

  function syncControlsFromConfig() {
    charsetPreset.value = CHARSETS[config.preset] ? config.preset : "custom";
    customChars.value = config.chars || CHARSETS.detailed;
    colorMode.value = config.colorMode;
    bgColorPicker.value = config.bgColor;
    bgColorHex.textContent = config.bgColor;
    invertToggle.checked = config.invert;
    boldToggle.checked = config.bold;
    scanlinesToggle.checked = config.scanlines;
    glowToggle.checked = config.glow;

    colsSlider.value = config.cols;
    fontSlider.value = config.fontSize;
    fpsSlider.value = config.fps;
    brightnessSlider.value = config.brightness;
    contrastSlider.value = config.contrast;
    gammaSlider.value = config.gamma;
    saturationSlider.value = config.saturation;
    ditherSelect.value = config.dither;
    edgeModeSelect.value = config.edgeMode;
    edgeThresholdSlider.value = config.edgeThreshold;

    colsVal.textContent = String(config.cols);
    fontVal.textContent = `${config.fontSize}px`;
    fpsVal.textContent = String(config.fps);
    brightnessVal.textContent = String(config.brightness);
    contrastVal.textContent = Number(config.contrast).toFixed(2);
    gammaVal.textContent = Number(config.gamma).toFixed(2);
    saturationVal.textContent = Number(config.saturation).toFixed(2);
    edgeThresholdVal.textContent = Number(config.edgeThreshold).toFixed(2);
    edgeThresholdField.classList.toggle("hidden", config.edgeMode === "off");

    document.querySelectorAll(".preset-card").forEach((card) => {
      card.classList.toggle("active", card.dataset.lookId === activeLookId);
    });
  }

  function updateGlowClass() {
    asciiCanvas.classList.toggle("crt-glow", Boolean(config.glow));
  }

  function updateViewModeUi() {
    viewModeBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === config.viewMode);
    });
    const isSplit = config.viewMode === "split";
    const isPip = config.viewMode === "pip";
    compareCanvas.classList.toggle("hidden", !isSplit);
    splitHandle.classList.toggle("hidden", !isSplit);
    pipWrap.classList.toggle("hidden", !isPip);
    applySplitPosition();
  }

  function applySplitPosition() {
    const pct = Math.max(0, Math.min(100, splitRatio * 100));
    compareCanvas.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    splitHandle.style.left = `${pct}%`;
    splitHandle.setAttribute("aria-valuenow", String(Math.round(pct)));
  }

  let toastTimer = null;
  function showToast(msg, duration = 2600) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add("hidden"), duration);
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const total = Math.floor(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function setUiLoaded(loaded) {
    emptyState.classList.toggle("hidden", loaded);
    canvasWrap.classList.toggle("hidden", !loaded);
    transportBar.classList.toggle("disabled", !loaded);
    const canExport = loaded && !exportKind;
    exportVideoBtn.disabled = !canExport;
    exportHtmlBtn.disabled = !canExport;
    exportTextLogBtn.disabled = !canExport;
    downloadPngBtn.disabled = !loaded;
    downloadTxtBtn.disabled = !loaded;
    copyTxtBtn.disabled = !loaded;
  }

  function updatePlayButton(playing) {
    playIcon.classList.toggle("hidden", playing);
    pauseIcon.classList.toggle("hidden", !playing);
  }

  function stopCurrentSources() {
    if (exportKind) cancelExport();
    if (webcamStream) {
      webcamStream.getTracks().forEach((t) => t.stop());
      webcamStream = null;
      video.srcObject = null;
    }
    if (objectUrl) {
      video.pause();
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
    demoPlaying = false;
    liveBadge.classList.add("hidden");
    webcamBtn.classList.remove("active");
    webcamBtnLabel.textContent = "Webcam";
  }

  function loadVideoFile(file) {
    if (!file) return;
    stopCurrentSources();

    mode = "video";
    sourceName = file.name.replace(/\.[^.]+$/, "") || "ascii-video";
    objectUrl = URL.createObjectURL(file);

    video.src = objectUrl;
    video.muted = false;
    video.playbackRate = Number(speedSelect.value);
    video.loop = isLooping;
    video.load();

    volOnIcon.classList.remove("hidden");
    volOffIcon.classList.add("hidden");
    fileInfoEl.textContent = `Loading ${file.name}…`;
    setUiLoaded(true);

    video.onloadedmetadata = () => {
      seekBar.disabled = false;
      seekBar.max = video.duration || 100;
      durationTimeEl.textContent = formatTime(video.duration);
      currentTimeEl.textContent = "00:00";
      fileInfoEl.textContent = `${file.name} · ${video.videoWidth}×${video.videoHeight} · ${formatTime(video.duration)}`;
      renderCurrentFrame(false);
      video.play().catch(() => {
        updatePlayButton(false);
        showToast("Video loaded — press Play to start.");
      });
    };

    video.onerror = () => {
      showToast("Couldn't decode this video codec. Try MP4 (H.264) or WebM.");
      updatePlayButton(false);
    };
  }

  function startDemo() {
    stopCurrentSources();
    mode = "demo";
    sourceName = "ascii-demo";
    demoTime = 0;
    demoPlaying = true;
    seekBar.disabled = false;
    seekBar.max = 10;
    durationTimeEl.textContent = "00:10";
    fileInfoEl.textContent = "Built-in animated demo · 320×180 · 00:10 loop";
    setUiLoaded(true);
    updatePlayButton(true);
    renderCurrentFrame(false);
  }

  async function toggleWebcam() {
    if (mode === "webcam") {
      stopCurrentSources();
      mode = "none";
      fileInfoEl.textContent = "No source loaded";
      renderStatsEl.textContent = "0 × 0 chars · 0 fps";
      setUiLoaded(false);
      showToast("Webcam stopped.");
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Webcam API is unavailable in this browser or context.");
      return;
    }

    stopCurrentSources();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: "user" },
        audio: false,
      });
      webcamStream = stream;
      mode = "webcam";
      sourceName = "ascii-webcam";
      video.srcObject = stream;
      video.muted = true;
      await video.play();

      liveBadge.classList.remove("hidden");
      webcamBtn.classList.add("active");
      webcamBtnLabel.textContent = "Stop Cam";
      seekBar.disabled = true;
      currentTimeEl.textContent = "LIVE";
      durationTimeEl.textContent = "LIVE";
      fileInfoEl.textContent = `Live webcam · ${video.videoWidth}×${video.videoHeight}`;
      setUiLoaded(true);
      updatePlayButton(true);
      renderCurrentFrame(false);
      showToast("Webcam active (mirrored).");
    } catch {
      showToast("Camera permission denied or no webcam found.");
    }
  }

  function getActiveSource() {
    if ((mode === "video" || mode === "webcam") && video.readyState >= 2) {
      return {
        el: video,
        width: video.videoWidth,
        height: video.videoHeight,
        mirror: mode === "webcam",
      };
    }
    if (mode === "demo") {
      return {
        el: demoCanvas,
        width: demoCanvas.width,
        height: demoCanvas.height,
        mirror: false,
      };
    }
    return null;
  }

  function drawOverlayPreviews(src) {
    const srcAspect = src.width / src.height;
    if (config.viewMode === "pip") {
      const pipW = 180;
      const pipH = Math.round(pipW / srcAspect);
      if (pipCanvas.width !== pipW || pipCanvas.height !== pipH) {
        pipCanvas.width = pipW;
        pipCanvas.height = pipH;
      }
      if (src.mirror) {
        pipCtx.save();
        pipCtx.scale(-1, 1);
        pipCtx.drawImage(src.el, -pipW, 0, pipW, pipH);
        pipCtx.restore();
      } else {
        pipCtx.drawImage(src.el, 0, 0, pipW, pipH);
      }
    }

    if (config.viewMode === "split") {
      if (compareCanvas.width !== asciiCanvas.width || compareCanvas.height !== asciiCanvas.height) {
        compareCanvas.width = asciiCanvas.width;
        compareCanvas.height = asciiCanvas.height;
      }
      if (src.mirror) {
        compareCtx.save();
        compareCtx.scale(-1, 1);
        compareCtx.drawImage(src.el, -compareCanvas.width, 0, compareCanvas.width, compareCanvas.height);
        compareCtx.restore();
      } else {
        compareCtx.drawImage(src.el, 0, 0, compareCanvas.width, compareCanvas.height);
      }
    }
  }

  function renderCurrentFrame(buildText = false) {
    const src = getActiveSource();
    if (!src || !src.width || !src.height) return;

    if (mode === "demo") {
      engine.drawDemoFrame(demoCtx, demoCanvas.width, demoCanvas.height, demoTime);
    }

    const result = engine.renderFrame({
      sourceEl: src.el,
      sourceWidth: src.width,
      sourceHeight: src.height,
      sampleCanvas,
      sampleCtx,
      targetCanvas: asciiCanvas,
      targetCtx: asciiCtx,
      config,
      buildText: buildText || exportKind === "txt" || exportKind === "html",
      mirror: src.mirror,
    });

    currentCols = result.cols;
    currentRows = result.rows;
    if (buildText || exportKind === "txt" || exportKind === "html") {
      lastAsciiText = result.text;
    }

    drawOverlayPreviews(src);
  }

  function tick(ts) {
    const dt = lastFrameTs ? Math.min(0.1, (ts - lastFrameTs) / 1000) : 0;
    lastFrameTs = ts;

    const minInterval = 1000 / Number(config.fps);
    const isPlaying =
      mode === "video"
        ? !video.paused && !video.ended
        : mode === "demo"
        ? demoPlaying
        : mode === "webcam";

    if (mode === "demo" && demoPlaying) {
      demoTime += dt * Number(speedSelect.value);
      if (demoTime >= 10) {
        if (isLooping && !exportKind) {
          demoTime %= 10;
        } else {
          demoTime = 10;
          demoPlaying = false;
          updatePlayButton(false);
          if (exportKind === "txt") finishTextExport();
          else if (exportKind === "html") finishHtmlExport();
        }
      }
      if (!isSeeking) {
        seekBar.value = demoTime;
        currentTimeEl.textContent = formatTime(demoTime);
      }
    } else if (mode === "video" && !isSeeking) {
      seekBar.value = video.currentTime || 0;
      currentTimeEl.textContent = formatTime(video.currentTime);
    }

    if (isPlaying && ts - lastRenderTs >= minInterval) {
      lastRenderTs = ts;
      renderCurrentFrame(false);

      fpsSamples.push(ts);
      while (fpsSamples.length && ts - fpsSamples[0] > 1000) fpsSamples.shift();
      renderStatsEl.textContent = `${currentCols} × ${currentRows} chars · ${fpsSamples.length} fps`;

      if (exportKind === "video") {
        updateExportBanner();
      } else if (exportKind === "txt" || exportKind === "html") {
        if (exportFrames.length < MAX_TEXT_EXPORT_FRAMES) {
          exportFrames.push(lastAsciiText);
        }
        updateExportBanner();
        if (exportFrames.length >= MAX_TEXT_EXPORT_FRAMES) {
          showToast(`Reached ${MAX_TEXT_EXPORT_FRAMES}-frame limit — finalizing export.`);
          if (exportKind === "txt") finishTextExport();
          else finishHtmlExport();
        }
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  // Export orchestration
  function beginExportBanner(text, stopLabel = "Cancel") {
    exportVideoBtn.disabled = true;
    exportHtmlBtn.disabled = true;
    exportTextLogBtn.disabled = true;
    exportBanner.classList.remove("hidden");
    exportProgressBar.style.width = "0%";
    exportBannerText.textContent = text;
    cancelExportBtn.textContent = stopLabel;
  }

  function updateExportBanner() {
    if (mode === "webcam") {
      exportBannerText.textContent =
        exportKind === "video"
          ? "Recording webcam ASCII…"
          : `Capturing webcam frames… (${exportFrames.length})`;
      exportProgressBar.style.width = "100%";
      return;
    }

    const total = mode === "video" ? video.duration || 1 : 10;
    const cur = mode === "video" ? video.currentTime || 0 : demoTime;
    const pct = Math.max(0, Math.min(100, (cur / total) * 100));
    exportProgressBar.style.width = `${pct}%`;

    if (exportKind === "video") {
      exportBannerText.textContent = `Recording ASCII video… ${Math.round(pct)}%`;
    } else {
      exportBannerText.textContent = `Capturing ASCII frames… ${Math.round(pct)}% (${exportFrames.length})`;
    }
  }

  function startVideoExport() {
    if (mode === "none" || exportKind) return;
    if (typeof MediaRecorder === "undefined") {
      showToast("Video export (MediaRecorder) is not supported in this browser.");
      return;
    }

    exportAborted = false;
    recordedChunks = [];
    renderCurrentFrame(false);

    const canvasStream = asciiCanvas.captureStream(Number(config.fps));
    const tracks = [...canvasStream.getVideoTracks()];

    if (mode === "video") {
      try {
        const mediaStream =
          typeof video.captureStream === "function"
            ? video.captureStream()
            : typeof video.mozCaptureStream === "function"
            ? video.mozCaptureStream()
            : null;
        if (mediaStream) {
          mediaStream.getAudioTracks().forEach((t) => tracks.push(t));
        }
      } catch {
        // Fallback to video-only recording
      }
    }

    recordedStream = new MediaStream(tracks);
    const mimeType = exporters.getSupportedVideoMime();

    try {
      mediaRecorder = new MediaRecorder(recordedStream, {
        mimeType: mimeType || undefined,
        videoBitsPerSecond: 6_000_000,
      });
    } catch {
      showToast("Could not initialize video recorder.");
      return;
    }

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      const aborted = exportAborted;
      const chunks = recordedChunks.slice();
      recordedChunks = [];
      cleanupExportUi();
      if (!aborted && chunks.length > 0) {
        exporters.triggerDownload(
          new Blob(chunks, { type: mimeType || "video/webm" }),
          `${sourceName}-ascii.webm`
        );
        showToast("ASCII video exported (.webm)!");
      } else if (aborted) {
        showToast("Export cancelled.");
      }
    };

    exportKind = "video";
    beginExportBanner(
      mode === "webcam" ? "Recording webcam ASCII…" : "Recording ASCII video… 0%",
      mode === "webcam" ? "Stop & Save" : "Cancel"
    );

    if (mode === "video") {
      video.loop = false;
      video.currentTime = 0;
      video.playbackRate = 1;
      speedSelect.value = "1";
      video.addEventListener("ended", finishVideoExport, { once: true });
      video.play().catch(() => showToast("Press Play to start recording."));
    } else if (mode === "demo") {
      demoTime = 0;
      demoPlaying = true;
      updatePlayButton(true);
      clearTimeout(demoExportTimer);
      demoExportTimer = setTimeout(() => {
        if (exportKind === "video") finishVideoExport();
      }, 10050);
    }

    mediaRecorder.start(200);
  }

  function finishVideoExport() {
    if (exportKind === "video" && mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
  }

  function startFrameSequenceExport(kind) {
    if (mode === "none" || exportKind) return;
    exportKind = kind;
    exportFrames = [];
    beginExportBanner(
      mode === "webcam" ? "Capturing webcam frames…" : "Capturing ASCII frames… 0%",
      mode === "webcam" ? "Stop & Save" : "Cancel"
    );

    if (mode === "video") {
      video.loop = false;
      video.currentTime = 0;
      video.playbackRate = 1;
      speedSelect.value = "1";
      video.addEventListener("ended", kind === "txt" ? finishTextExport : finishHtmlExport, {
        once: true,
      });
      video.play().catch(() => {});
    } else if (mode === "demo") {
      demoTime = 0;
      demoPlaying = true;
      updatePlayButton(true);
    }
  }

  function finishTextExport() {
    if (exportKind !== "txt") return;
    const content = exportFrames
      .map((frame, i) => `=== FRAME ${i + 1} ===\n${frame}`)
      .join("\n\n");
    if (content) {
      exporters.triggerDownload(
        new Blob([content], { type: "text/plain;charset=utf-8" }),
        `${sourceName}-ascii-frames.txt`
      );
      showToast(`Exported ${exportFrames.length} ASCII text frames!`);
    }
    cleanupExportUi();
  }

  function finishHtmlExport() {
    if (exportKind !== "html") return;
    if (exportFrames.length > 0) {
      const fgMap = {
        green: "#3ddc84",
        amber: "#ffb454",
        cyan: "#56d4ff",
        ink: "#141619",
      };
      const html = exporters.buildStandaloneHtmlPlayer({
        title: sourceName,
        frames: exportFrames,
        fps: Math.min(30, Number(config.fps)),
        bgColor: config.bgColor,
        fgColor: fgMap[config.colorMode] || "#e6edf3",
      });
      exporters.triggerDownload(
        new Blob([html], { type: "text/html;charset=utf-8" }),
        `${sourceName}-ascii-player.html`
      );
      showToast(`Exported standalone player (${exportFrames.length} frames)!`);
    }
    cleanupExportUi();
  }

  function cancelExport() {
    if (!exportKind) return;
    if (mode === "webcam") {
      // For live webcam, clicking the button finishes and saves the recording
      if (exportKind === "video") finishVideoExport();
      else if (exportKind === "txt") finishTextExport();
      else if (exportKind === "html") finishHtmlExport();
      return;
    }

    if (exportKind === "video") {
      exportAborted = true;
      finishVideoExport();
    } else {
      cleanupExportUi();
      showToast("Export cancelled.");
    }
  }

  function cleanupExportUi() {
    exportKind = null;
    exportFrames = [];
    clearTimeout(demoExportTimer);
    demoExportTimer = null;
    video.removeEventListener("ended", finishVideoExport);
    video.removeEventListener("ended", finishTextExport);
    video.removeEventListener("ended", finishHtmlExport);
    video.loop = isLooping;
    if (recordedStream) {
      recordedStream.getTracks().forEach((t) => t.stop());
      recordedStream = null;
    }
    exportBanner.classList.add("hidden");
    const ready = mode !== "none";
    exportVideoBtn.disabled = !ready;
    exportHtmlBtn.disabled = !ready;
    exportTextLogBtn.disabled = !ready;
  }

  function downloadCurrentPng() {
    if (mode === "none") return;
    renderCurrentFrame(false);
    asciiCanvas.toBlob((blob) => {
      if (blob) {
        exporters.triggerDownload(blob, `${sourceName}-frame.png`);
        showToast("PNG frame saved!");
      }
    }, "image/png");
  }

  function downloadCurrentTxt() {
    if (mode === "none") return;
    renderCurrentFrame(true);
    exporters.triggerDownload(
      new Blob([lastAsciiText], { type: "text/plain;charset=utf-8" }),
      `${sourceName}-frame.txt`
    );
    showToast("TXT frame saved!");
  }

  async function copyCurrentTxt() {
    if (mode === "none") return;
    renderCurrentFrame(true);
    try {
      await navigator.clipboard.writeText(lastAsciiText);
      showToast("ASCII frame copied to clipboard!");
    } catch {
      showToast("Clipboard blocked — use Save TXT instead.");
    }
  }

  function togglePlay() {
    if (mode === "video") {
      if (video.paused || video.ended) video.play().catch(() => {});
      else video.pause();
    } else if (mode === "demo") {
      demoPlaying = !demoPlaying;
      updatePlayButton(demoPlaying);
    }
  }

  function setConfigField(key, value) {
    config[key] = value;
    activeLookId = "";
    document.querySelectorAll(".preset-card").forEach((c) => c.classList.remove("active"));
    saveConfig();
    renderCurrentFrame(false);
  }

  function switchTab(tabName) {
    tabBtns.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    tabPanes.forEach((pane) => {
      pane.classList.toggle("active", pane.id === `tab-${tabName}`);
    });
  }

  function updateSplitFromPointer(clientX) {
    const rect = canvasStack.getBoundingClientRect();
    if (!rect.width) return;
    splitRatio = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / rect.width));
    applySplitPosition();
  }

  function bindEvents() {
    // Tabs
    tabBtns.forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));

    // Upload
    uploadTrigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        videoInput.click();
      }
    });
    videoInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) loadVideoFile(file);
      videoInput.value = "";
    });

    // Demo & Webcam
    demoBtn.addEventListener("click", startDemo);
    emptyDemoBtn.addEventListener("click", startDemo);
    webcamBtn.addEventListener("click", toggleWebcam);
    emptyWebcamBtn.addEventListener("click", toggleWebcam);

    // Drag & Drop
    ["dragenter", "dragover"].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.add("drag-over");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropZone.classList.remove("drag-over");
      });
    });
    dropZone.addEventListener("drop", (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (file.type.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogv|ogg|mkv|avi)$/i.test(file.name)) {
        loadVideoFile(file);
      } else {
        showToast("Please drop a valid video file (MP4, WebM, MOV, etc.).");
      }
    });

    // Video lifecycle
    video.addEventListener("play", () => updatePlayButton(true));
    video.addEventListener("pause", () => updatePlayButton(false));
    video.addEventListener("ended", () => {
      updatePlayButton(false);
      if (exportKind === "video") finishVideoExport();
      else if (exportKind === "txt") finishTextExport();
      else if (exportKind === "html") finishHtmlExport();
    });
    video.addEventListener("seeked", () => renderCurrentFrame(false));

    // Transport
    playPauseBtn.addEventListener("click", togglePlay);
    asciiCanvas.addEventListener("click", togglePlay);
    restartBtn.addEventListener("click", () => {
      if (mode === "video") {
        video.currentTime = 0;
        renderCurrentFrame(false);
      } else if (mode === "demo") {
        demoTime = 0;
        renderCurrentFrame(false);
      }
    });
    seekBar.addEventListener("input", () => {
      isSeeking = true;
      const val = Number(seekBar.value);
      currentTimeEl.textContent = formatTime(val);
      if (mode === "video") video.currentTime = val;
      else if (mode === "demo") {
        demoTime = val;
        renderCurrentFrame(false);
      }
    });
    seekBar.addEventListener("change", () => {
      isSeeking = false;
      renderCurrentFrame(false);
    });
    muteBtn.addEventListener("click", () => {
      if (mode === "webcam") return;
      video.muted = !video.muted;
      volOnIcon.classList.toggle("hidden", video.muted);
      volOffIcon.classList.toggle("hidden", !video.muted);
    });
    speedSelect.addEventListener("change", () => {
      video.playbackRate = Number(speedSelect.value);
    });
    loopBtn.addEventListener("click", () => {
      isLooping = !isLooping;
      video.loop = isLooping;
      loopBtn.classList.toggle("active", isLooping);
    });
    fullscreenBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) dropZone.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    // Split slider dragging
    splitHandle.addEventListener("pointerdown", (e) => {
      draggingSplit = true;
      splitHandle.setPointerCapture(e.pointerId);
      updateSplitFromPointer(e.clientX);
    });
    splitHandle.addEventListener("pointermove", (e) => {
      if (draggingSplit) updateSplitFromPointer(e.clientX);
    });
    splitHandle.addEventListener("pointerup", () => {
      draggingSplit = false;
    });
    splitHandle.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        splitRatio = Math.max(0.02, splitRatio - 0.05);
        applySplitPosition();
      } else if (e.key === "ArrowRight") {
        splitRatio = Math.min(0.98, splitRatio + 0.05);
        applySplitPosition();
      }
    });

    // Style controls
    charsetPreset.addEventListener("change", () => {
      const val = charsetPreset.value;
      if (CHARSETS[val]) {
        config.preset = val;
        config.chars = CHARSETS[val];
        customChars.value = config.chars;
        activeLookId = "";
        saveConfig();
        renderCurrentFrame(false);
      }
    });
    customChars.addEventListener("input", () => {
      config.preset = "custom";
      charsetPreset.value = "custom";
      setConfigField("chars", customChars.value);
    });
    colorMode.addEventListener("change", () => setConfigField("colorMode", colorMode.value));
    bgColorPicker.addEventListener("input", () => {
      bgColorHex.textContent = bgColorPicker.value;
      setConfigField("bgColor", bgColorPicker.value);
    });
    viewModeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        config.viewMode = btn.dataset.view;
        saveConfig();
        updateViewModeUi();
        renderCurrentFrame(false);
      });
    });
    invertToggle.addEventListener("change", () => setConfigField("invert", invertToggle.checked));
    boldToggle.addEventListener("change", () => setConfigField("bold", boldToggle.checked));
    scanlinesToggle.addEventListener("change", () =>
      setConfigField("scanlines", scanlinesToggle.checked)
    );
    glowToggle.addEventListener("change", () => {
      setConfigField("glow", glowToggle.checked);
      updateGlowClass();
    });

    // Adjust controls
    const bindSlider = (el, key, outEl, fmt = (v) => v) => {
      el.addEventListener("input", () => {
        const val = Number(el.value);
        outEl.textContent = fmt(val);
        setConfigField(key, val);
      });
    };
    bindSlider(colsSlider, "cols", colsVal, (v) => String(v));
    bindSlider(fontSlider, "fontSize", fontVal, (v) => `${v}px`);
    bindSlider(fpsSlider, "fps", fpsVal, (v) => String(v));
    bindSlider(brightnessSlider, "brightness", brightnessVal, (v) => String(v));
    bindSlider(contrastSlider, "contrast", contrastVal, (v) => v.toFixed(2));
    bindSlider(gammaSlider, "gamma", gammaVal, (v) => v.toFixed(2));
    bindSlider(saturationSlider, "saturation", saturationVal, (v) => v.toFixed(2));
    bindSlider(edgeThresholdSlider, "edgeThreshold", edgeThresholdVal, (v) => v.toFixed(2));

    ditherSelect.addEventListener("change", () => setConfigField("dither", ditherSelect.value));
    edgeModeSelect.addEventListener("change", () => {
      edgeThresholdField.classList.toggle("hidden", edgeModeSelect.value === "off");
      setConfigField("edgeMode", edgeModeSelect.value);
    });

    // Exports
    exportVideoBtn.addEventListener("click", startVideoExport);
    exportHtmlBtn.addEventListener("click", () => startFrameSequenceExport("html"));
    exportTextLogBtn.addEventListener("click", () => startFrameSequenceExport("txt"));
    downloadPngBtn.addEventListener("click", downloadCurrentPng);
    downloadTxtBtn.addEventListener("click", downloadCurrentTxt);
    copyTxtBtn.addEventListener("click", copyCurrentTxt);
    cancelExportBtn.addEventListener("click", cancelExport);

    // Reset
    resetBtn.addEventListener("click", () => {
      config = { ...DEFAULTS };
      activeLookId = "truecolor";
      syncControlsFromConfig();
      updateViewModeUi();
      updateGlowClass();
      saveConfig();
      renderCurrentFrame(false);
      showToast("Settings reset to defaults.");
    });

    // Shortcuts modal
    const toggleShortcuts = (show) => shortcutsModal.classList.toggle("hidden", !show);
    shortcutsBtn.addEventListener("click", () => toggleShortcuts(true));
    closeShortcutsBtn.addEventListener("click", () => toggleShortcuts(false));
    shortcutsModal.addEventListener("click", (e) => {
      if (e.target === shortcutsModal) toggleShortcuts(false);
    });

    // Keyboard hotkeys
    window.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") {
        return;
      }
      if (e.key === "Escape") {
        toggleShortcuts(false);
        return;
      }
      if (e.key === "?") {
        toggleShortcuts(shortcutsModal.classList.contains("hidden"));
        return;
      }
      if (e.code === "Space" && mode !== "none") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight" && mode === "video") {
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 5);
      } else if (e.code === "ArrowLeft" && mode === "video") {
        video.currentTime = Math.max(0, video.currentTime - 5);
      } else if (e.key === "." && mode === "video" && video.paused) {
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 1 / 30);
      } else if (e.key === "," && mode === "video" && video.paused) {
        video.currentTime = Math.max(0, video.currentTime - 1 / 30);
      } else if ((e.key === "f" || e.key === "F") && mode !== "none") {
        fullscreenBtn.click();
      } else if ((e.key === "m" || e.key === "M") && mode === "video") {
        muteBtn.click();
      } else if (e.key === "s" || e.key === "S") {
        config.viewMode = config.viewMode === "split" ? "ascii" : "split";
        saveConfig();
        updateViewModeUi();
        renderCurrentFrame(false);
      }
    });

    window.addEventListener("beforeunload", () => {
      cancelAnimationFrame(rafId);
      stopCurrentSources();
    });
  }

  init();
})();
