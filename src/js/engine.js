(() => {
  "use strict";

  const AsciiStudio = (window.AsciiStudio = window.AsciiStudio || {});

  const FONT_FAMILY =
    '"Cascadia Mono", "JetBrains Mono", "Fira Code", Consolas, "Liberation Mono", Menlo, monospace';
  const CHAR_ASPECT = 0.6;
  const LINE_HEIGHT_RATIO = 1.05;

  // Normalized 4x4 Bayer matrix for flicker-free ordered dithering
  const BAYER_4X4 = [
    0 / 16 - 0.5, 8 / 16 - 0.5, 2 / 16 - 0.5, 10 / 16 - 0.5,
    12 / 16 - 0.5, 4 / 16 - 0.5, 14 / 16 - 0.5, 6 / 16 - 0.5,
    3 / 16 - 0.5, 11 / 16 - 0.5, 1 / 16 - 0.5, 9 / 16 - 0.5,
    15 / 16 - 0.5, 7 / 16 - 0.5, 13 / 16 - 0.5, 5 / 16 - 0.5,
  ];

  // Reusable typed arrays to keep allocations minimal during 60fps playback
  let lumBuffer = new Float32Array(0);
  let ditherBuffer = new Float32Array(0);

  function ensureBuffers(count) {
    if (lumBuffer.length < count) {
      lumBuffer = new Float32Array(count);
      ditherBuffer = new Float32Array(count);
    }
  }

  function clampByte(v) {
    return v < 0 ? 0 : v > 255 ? 255 : v;
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function thermalColor(norm) {
    const n = clamp01(norm);
    let r, g, b;
    if (n < 0.25) {
      const k = n / 0.25;
      r = 16 * (1 - k);
      g = 40 + 185 * k;
      b = 155 + 100 * k;
    } else if (n < 0.5) {
      const k = (n - 0.25) / 0.25;
      r = 35 + 215 * k;
      g = 225 + 20 * k;
      b = 255 * (1 - k);
    } else if (n < 0.75) {
      const k = (n - 0.5) / 0.25;
      r = 252;
      g = 245 - 125 * k;
      b = 10;
    } else {
      const k = (n - 0.75) / 0.25;
      r = 255;
      g = 120 + 135 * k;
      b = 10 + 235 * k;
    }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }

  function getEdgeChar(gx, gy) {
    const absX = Math.abs(gx);
    const absY = Math.abs(gy);
    if (absX > absY * 2.1) return "|";
    if (absY > absX * 2.1) return "-";
    // Map gradient normal direction to visual stroke tangent
    return gx * gy > 0 ? "/" : "\\";
  }

  function drawDemoFrame(ctx, width, height, t) {
    const cx = width / 2;
    const cy = height / 2;

    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#090f1f");
    bg.addColorStop(0.5, "#151f38");
    bg.addColorStop(1, "#070b14");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Expanding neon wave rings
    for (let i = 0; i < 4; i++) {
      const r = (t * 42 + i * 52) % 220;
      const alpha = Math.max(0, 1 - r / 220) * 0.65;
      ctx.strokeStyle = `hsla(${(t * 45 + i * 70) % 360}, 88%, 62%, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Horizon perspective grid
    ctx.strokeStyle = "rgba(61, 220, 132, 0.22)";
    ctx.lineWidth = 1;
    const horizon = height * 0.66;
    for (let i = 0; i < 7; i++) {
      const p = ((t * 0.6 + i / 7) % 1);
      const y = horizon + p * p * (height - horizon);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Orbiting shaded spheres
    for (let i = 0; i < 5; i++) {
      const ang = t * 1.35 + (i * Math.PI * 2) / 5;
      const sx = cx + Math.cos(ang) * 98;
      const sy = cy - 6 + Math.sin(ang * 1.5) * 42;
      const sr = 18 + Math.sin(ang) * 7;
      const sg = ctx.createRadialGradient(sx - sr * 0.35, sy - sr * 0.35, 2, sx, sy, sr);
      sg.addColorStop(0, "#ffffff");
      sg.addColorStop(0.45, `hsl(${(t * 60 + i * 68) % 360}, 92%, 60%)`);
      sg.addColorStop(1, "#090a12");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotating center prism
    ctx.save();
    ctx.translate(cx, cy - 6);
    ctx.rotate(t * 0.9);
    const size = 34 + Math.sin(t * 3) * 5;
    const cg = ctx.createLinearGradient(-size, -size, size, size);
    cg.addColorStop(0, "#3ddc84");
    cg.addColorStop(0.5, "#facc15");
    cg.addColorStop(1, "#fb7185");
    ctx.fillStyle = cg;
    ctx.fillRect(-size, -size, size * 2, size * 2);
    ctx.fillStyle = "#080b12";
    ctx.fillRect(-size * 0.48, -size * 0.48, size * 0.96, size * 0.96);
    ctx.restore();

    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ASCII STUDIO", cx, height - 16);
  }

  /**
   * Renders one video/canvas source frame into ASCII on `targetCanvas`.
   * Returns { cols, rows, text }.
   */
  function renderFrame({
    sourceEl,
    sourceWidth,
    sourceHeight,
    sampleCanvas,
    sampleCtx,
    targetCanvas,
    targetCtx,
    config,
    buildText = false,
    mirror = false,
  }) {
    const ramp =
      config.chars && config.chars.length >= 2
        ? config.chars
        : AsciiStudio.CHARSETS.standard;
    const rampLen = ramp.length;
    const cols = config.cols;
    const fontSize = config.fontSize;
    const brightness = config.brightness;
    const contrast = config.contrast;
    const gammaInv = 1 / Math.max(0.2, config.gamma || 1);
    const saturation = config.saturation;
    const invert = config.invert;
    const colorType = config.colorMode;
    const dither = config.dither;
    const edgeMode = config.edgeMode;
    const edgeThreshold = config.edgeThreshold;

    const srcAspect = sourceWidth / sourceHeight;
    const rows = Math.max(12, Math.round((cols / srcAspect) * CHAR_ASPECT));
    const count = cols * rows;
    ensureBuffers(count);

    // Resize sampling buffer if needed
    if (sampleCanvas.width !== cols || sampleCanvas.height !== rows) {
      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
    }

    if (mirror) {
      sampleCtx.save();
      sampleCtx.scale(-1, 1);
      sampleCtx.drawImage(sourceEl, -cols, 0, cols, rows);
      sampleCtx.restore();
    } else {
      sampleCtx.drawImage(sourceEl, 0, 0, cols, rows);
    }

    const pixels = sampleCtx.getImageData(0, 0, cols, rows).data;

    // Pass 1: Color adjustment + perceptual luminance grid
    const applySat = Math.abs(saturation - 1) > 0.01 && colorType === "color";
    const applyGamma = Math.abs(gammaInv - 1) > 0.01;

    for (let i = 0; i < count; i++) {
      const idx = i * 4;
      let r = (pixels[idx] - 128) * contrast + 128 + brightness;
      let g = (pixels[idx + 1] - 128) * contrast + 128 + brightness;
      let b = (pixels[idx + 2] - 128) * contrast + 128 + brightness;

      r = clampByte(r);
      g = clampByte(g);
      b = clampByte(b);

      if (applySat) {
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        r = clampByte(gray + (r - gray) * saturation);
        g = clampByte(gray + (g - gray) * saturation);
        b = clampByte(gray + (b - gray) * saturation);
      }

      pixels[idx] = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;

      let norm = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (applyGamma) norm = Math.pow(clamp01(norm), gammaInv);
      if (invert) norm = 1 - norm;
      lumBuffer[i] = norm;
      ditherBuffer[i] = norm;
    }

    // Pass 2: Optional Floyd-Steinberg error diffusion on luminance grid
    if (dither === "floyd" && edgeMode !== "edges") {
      const levels = rampLen - 1;
      for (let y = 0; y < rows; y++) {
        const rowOff = y * cols;
        for (let x = 0; x < cols; x++) {
          const i = rowOff + x;
          const oldVal = clamp01(ditherBuffer[i]);
          const newVal = Math.round(oldVal * levels) / levels;
          const err = oldVal - newVal;
          ditherBuffer[i] = newVal;

          if (x + 1 < cols) ditherBuffer[i + 1] += err * 0.4375;
          if (y + 1 < rows) {
            const nextRow = i + cols;
            if (x > 0) ditherBuffer[nextRow - 1] += err * 0.1875;
            ditherBuffer[nextRow] += err * 0.3125;
            if (x + 1 < cols) ditherBuffer[nextRow + 1] += err * 0.0625;
          }
        }
      }
    }

    // Output canvas sizing
    const cellW = fontSize * CHAR_ASPECT;
    const cellH = fontSize * LINE_HEIGHT_RATIO;
    const outW = Math.ceil(cols * cellW);
    const outH = Math.ceil(rows * cellH);

    if (targetCanvas.width !== outW || targetCanvas.height !== outH) {
      targetCanvas.width = outW;
      targetCanvas.height = outH;
    }

    targetCtx.fillStyle = config.bgColor;
    targetCtx.fillRect(0, 0, outW, outH);

    targetCtx.font = `${config.bold ? "700" : "400"} ${fontSize}px ${FONT_FAMILY}`;
    targetCtx.textBaseline = "top";
    targetCtx.textAlign = "left";

    // Configure single-color fill when applicable
    if (colorType === "green") targetCtx.fillStyle = "#3ddc84";
    else if (colorType === "amber") targetCtx.fillStyle = "#ffb454";
    else if (colorType === "cyan") targetCtx.fillStyle = "#56d4ff";
    else if (colorType === "mono") targetCtx.fillStyle = "#e6edf3";
    else if (colorType === "ink") targetCtx.fillStyle = "#141619";

    const useEdge = edgeMode === "overlay" || edgeMode === "edges";
    const textLines = buildText ? new Array(rows) : null;

    for (let y = 0; y < rows; y++) {
      let rowStr = "";
      const py = y * cellH;
      const rowOff = y * cols;
      const hasVertical = y > 0 && y < rows - 1;

      for (let x = 0; x < cols; x++) {
        const i = rowOff + x;
        let ch = " ";
        let norm = ditherBuffer[i];

        if (useEdge && hasVertical && x > 0 && x < cols - 1) {
          // 3x3 Sobel operator on original (non-dithered) luminance
          const tl = lumBuffer[i - cols - 1];
          const tc = lumBuffer[i - cols];
          const tr = lumBuffer[i - cols + 1];
          const ml = lumBuffer[i - 1];
          const mr = lumBuffer[i + 1];
          const bl = lumBuffer[i + cols - 1];
          const bc = lumBuffer[i + cols];
          const br = lumBuffer[i + cols + 1];

          const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
          const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
          const mag = Math.hypot(gx, gy) * 0.25;

          if (mag >= edgeThreshold) {
            ch = getEdgeChar(gx, gy);
          } else if (edgeMode === "edges") {
            ch = " ";
          } else {
            if (dither === "bayer") {
              norm = clamp01(norm + BAYER_4X4[((y & 3) << 2) | (x & 3)] * (1 / Math.max(2, rampLen - 1)));
            }
            ch = ramp[Math.min(rampLen - 1, Math.floor(clamp01(norm) * rampLen))];
          }
        } else if (edgeMode === "edges") {
          ch = " ";
        } else {
          if (dither === "bayer") {
            norm = clamp01(norm + BAYER_4X4[((y & 3) << 2) | (x & 3)] * (1 / Math.max(2, rampLen - 1)));
          }
          ch = ramp[Math.min(rampLen - 1, Math.floor(clamp01(norm) * rampLen))];
        }

        if (buildText) rowStr += ch;
        if (ch === " ") continue;

        if (colorType === "color") {
          const idx = i * 4;
          targetCtx.fillStyle = `rgb(${pixels[idx]},${pixels[idx + 1]},${pixels[idx + 2]})`;
        } else if (colorType === "heatmap") {
          targetCtx.fillStyle = thermalColor(lumBuffer[i]);
        }

        targetCtx.fillText(ch, x * cellW, py);
      }
      if (buildText) textLines[y] = rowStr;
    }

    if (config.scanlines) {
      targetCtx.fillStyle = "rgba(0, 0, 0, 0.24)";
      for (let y = 0; y < outH; y += 3) {
        targetCtx.fillRect(0, y, outW, 1);
      }
    }

    return {
      cols,
      rows,
      text: buildText ? textLines.join("\n") : "",
    };
  }

  AsciiStudio.engine = {
    renderFrame,
    drawDemoFrame,
    FONT_FAMILY,
    CHAR_ASPECT,
    LINE_HEIGHT_RATIO,
  };
})();
