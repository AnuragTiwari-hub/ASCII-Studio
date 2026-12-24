# ASCII Studio

**Real-time video & webcam to ASCII art converter — 100% client-side, zero dependencies.**

Upload any video, drag & drop a file, open your live webcam, or launch the built-in animated demo to render crisp ASCII art right in your browser. Export your output as a `.webm` video, `.png` frame, `.txt` ASCII art, or a standalone animated `.html` player.

---

## Features

- **Multiple Input Sources**
  - Upload or drag & drop any browser-playable video (`MP4`, `WebM`, `MOV`, `OGG`, `M4V`)
  - Live **Webcam** mode (mirrored automatically)
  - Built-in procedural **Demo** animation for instant previewing
- **One-Click Look Presets**
  - `True Color`, `Matrix`, `Amber CRT`, `Blueprint`, `Thermal`, and `Noir Paper`
- **Advanced Rendering Engine**
  - Canvas-based renderer (smooth playback even at high column counts and full color)
  - **Dithering**: `None`, **Bayer 4×4** (flicker-free ordered dithering), and **Floyd–Steinberg** error diffusion
  - **Sobel Edge Detection**: directional edge glyphs (`|`, `-`, `/`, `\`) in `Overlay` or `Edges Only` wireframe mode
  - **Character Ramps**: 8 built-in presets (`Standard`, `Detailed`, `Blocks`, `Minimal`, `Binary`, `Katakana / Matrix`, `Clean Dots`, `Retro Shade`) + custom character input
  - **Color Modes**: Original Video Color, Terminal Green, Amber CRT, Cyber Cyan, Classic Monochrome, Dark Ink (Light Paper), and Thermal Gradient
  - Live **Brightness**, **Contrast**, **Gamma**, **Saturation**, **Invert**, **Bold Glyphs**, **Scanlines**, and **CRT Glow**
- **Comparison Views**
  - `ASCII Only`, draggable **Split Compare** slider (original vs. ASCII), and **Picture-in-Picture** original preview
- **Export Options**
  - **Video (`.webm`)** via `MediaRecorder` (includes audio when supported by your browser)
  - **Standalone Player (`.html`)** — self-contained offline animated ASCII player with play/pause and scrubber
  - **Frame Sequence (`.txt`)** — captures frames into a multi-frame text log
  - **PNG Snapshot**, **TXT Frame**, and **Copy to Clipboard**
- **Privacy First**
  - Everything runs locally in your browser; videos and webcam streams never leave your device.
- **Persistent Settings**
  - Tweaked controls are automatically saved to `localStorage` with one-click reset.

---

## Quick Start

### Option 1: Open Locally
Double-click `index.html` in Chrome, Edge, Firefox, or Safari. No install, bundler, or server required.

### Option 2: Deploy Free on GitHub Pages
1. Push this repository to GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**, pick `main` and `/ (root)`.
4. Save — your live app will be available at `https://<your-username>.github.io/<repo-name>/`.

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause |
| `←` / `→` | Seek ±5 seconds |
| `,` / `.` | Step one frame backward / forward (when paused) |
| `M` | Mute / Unmute audio |
| `F` | Toggle fullscreen |
| `S` | Toggle Split Compare view |
| `?` | Show / hide shortcuts modal |

---

## Project Structure

```text
.
├── index.html            # Main entry point (GitHub Pages ready)
├── src/
│   ├── css/
│   │   └── style.css     # Responsive studio UI & theme styles
│   └── js/
│       ├── presets.js    # Character ramps, look presets, and defaults
│       ├── engine.js     # ASCII renderer (Sobel edges, Bayer/Floyd dithering, demo scene)
│       ├── exporters.js  # Download helpers, MediaRecorder MIME detection, HTML player builder
│       └── app.js        # UI controller, webcam/video/demo lifecycle, split slider, hotkeys
├── CONTRIBUTING.md
├── LICENSE               # MIT License
└── README.md
```

---

## Browser Notes

- **Video Export (`.webm`)** uses the browser's `MediaRecorder` API (best supported in Chrome, Edge, and Firefox).
- **Audio Capture** during `.webm` export uses `video.captureStream()` where available; otherwise the video exports silently.
- **Webcam Mode** works on `https://`, `http://localhost`, and modern browsers allowing local camera access.

---

## License

Released under the [MIT License](LICENSE).
