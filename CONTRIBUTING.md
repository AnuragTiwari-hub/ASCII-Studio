# Contributing to ASCII Studio

Thanks for considering a contribution! Because this project has zero build steps or external dependencies, contributing is straightforward.

## Local Setup

1. Clone the repository.
2. Open `index.html` directly in your browser (or run any static file server, e.g. `npx serve` or `python -m http.server`).
3. Make changes in `src/js/` or `src/css/` and refresh the page.

## Guidelines

- Keep the app **100% client-side** and **zero-dependency**.
- Avoid ES module imports (`type="module"`) so `index.html` continues to work directly over `file://` without CORS errors.
- Test your changes with uploaded video, the built-in demo, and (if relevant) webcam input.
- Run syntax checks before opening a pull request:
  ```bash
  node --check src/js/presets.js
  node --check src/js/engine.js
  node --check src/js/exporters.js
  node --check src/js/app.js
  ```
