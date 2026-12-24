# Changelog

All notable changes to **ASCII Studio** are documented in this file.

## [2.0.0] - 2026-12-25

### Added
- Modular architecture (`src/css/style.css`, `src/js/presets.js`, `src/js/engine.js`, `src/js/exporters.js`, `src/js/app.js`)
- 6 one-click look presets (`True Color`, `Matrix`, `Amber CRT`, `Blueprint`, `Thermal`, `Noir Paper`)
- `Bayer 4×4` ordered dithering and `Floyd–Steinberg` error diffusion
- Sobel edge detection (`Overlay` and `Edges Only` directional wireframe modes)
- Live mirrored webcam mode with recording support
- Draggable Split Compare slider (`ASCII` / `Split` / `PiP` view modes)
- Gamma, saturation, and CRT phosphor glow controls
- Standalone offline animated `.html` player export
- Tabbed sidebar (`Style`, `Adjust`, `Export`), keyboard shortcuts modal (`?`), and `localStorage` persistence
- GitHub Pages workflow, issue/PR templates, MIT license, and documentation

## [1.0.0] - 2026-12-24

### Added
- Initial client-side video-to-ASCII converter with canvas rendering
- Built-in animated demo mode and drag-and-drop video upload
- WebM video recording, PNG snapshot, TXT frame, and multi-frame text log export
