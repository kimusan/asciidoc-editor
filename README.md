# AsciiDoc Editor

<p align="center">
  <img src="https://raw.githubusercontent.com/kimusan/asciidoc-editor/main/assets/logo.png" alt="AsciiDoc Editor logo" width="480" />
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/kimusan/asciidoc-editor/main/assets/screenshot.png" alt="AsciiDoc Editor screenshot" width="960" />
</p>

AsciiDoc Editor is a standalone desktop app for writing and editing AsciiDoc with a live preview, integrated workspace tools, and export options.

It is built with Electron and Vite, and uses `asciidoctor.js` for standards-based AsciiDoc rendering.

## Highlights

- Live source + preview editing with resizable split view and two-way scroll sync
- Built-in git integration: status badges in the workspace tree, a diff view against HEAD, and a stage-and-commit panel
- AsciiDoc autocomplete: block templates, source languages, document attributes, and macros
- Snippet expansion in the editor for frequently used markup
- Spell checking with downloadable language packs
- Typewriter scrolling and paragraph focus dimming for distraction-free writing
- Mermaid diagram rendering in the preview
- Paginated PDF export via Paged.js, alongside HTML and DocBook 5
- Command palette (Ctrl+K / Ctrl+Shift+P) for actions, open tabs, the outline, and workspace files
- Compact interface with a slim toolbar, status bar, and optional classic menu bar (Alt)
- Built-in themes for the app and editor; the preview can be kept light or dark independently of the app theme
- AsciiDoc rendering via `asciidoctor.js` (includes, attributes, xrefs, tables, footnotes, conditionals, and more)
- Syntax-highlighted editor with AsciiDoc-aware coloring
- In-document find and replace with match navigation
- Workspace browser with recursive filtering and drag-to-insert assets
- Workspace-wide search and replace across project files
- Built-in searchable markup reference with snippet insertion
- Portable `.adp` project files with project/session restore
- Automatic update checks, with in-app self-updates on supported platforms

## Installation

Download the latest release for your platform from the [GitHub Releases page](https://github.com/kimusan/asciidoc-editor/releases/latest):

**Linux**

- `AsciiDoc.Editor-*.AppImage` — make it executable and run it:

```bash
chmod +x AsciiDoc.Editor-*.AppImage
./AsciiDoc.Editor-*.AppImage
```

- Or install the `.deb`, `.rpm`, or `.pacman` package with your package manager.
- Note: the AppImage needs FUSE 2 support (on Ubuntu 24.04 that is typically `libfuse2t64`).

**Windows**

- `AsciiDoc.Editor.Setup.*.exe` — the standard installer.
- `AsciiDoc.Editor.*.exe` or the `-win.zip` — no installation required; just run and go.

Once installed, the app checks for new releases automatically and updates itself in place on supported platforms.

## Screenshots

The hero shot at the top shows the default dark theme with the workspace tree carrying live git status badges. Built-in git integration lets you stage and commit changes without leaving the editor:

<p align="center">
  <img src="https://raw.githubusercontent.com/kimusan/asciidoc-editor/main/assets/screenshot-git-commit.png" alt="Git commit panel" width="860" />
</p>

Compare the open document against the version committed in git:

<p align="center">
  <img src="https://raw.githubusercontent.com/kimusan/asciidoc-editor/main/assets/screenshot-git-diff.png" alt="Git diff view" width="860" />
</p>

Light themes are included too — here is the same document in Porcelain:

<p align="center">
  <img src="https://raw.githubusercontent.com/kimusan/asciidoc-editor/main/assets/screenshot-theme-porcelain.png" alt="Editor in the Porcelain light theme" width="860" />
</p>

## Project Structure

- `electron/`: Electron main process, preload bridge, rendering/export helpers, app state
- `src/`: Renderer UI (Vite), editor integration, syntax support, styles
- `samples/`: A comprehensive AsciiDoc showcase document ([`testdoc.adoc`](samples/testdoc.adoc)) exercising nearly every formatting feature the editor renders — headings and parts, admonitions, lists of every style, tables with spans and block cells, includes with tags and leveloffset, Mermaid and MSC diagrams, and more. Open it in the editor to smoke-test the preview, or use it as a syntax cheat sheet. Its companion files (`chronicles-poem.txt`, images, banner) must stay in the same folder so includes and images resolve.
- `tests/`: Unit tests for rendering and services, plus Playwright end-to-end tests driving the packaged layout
- `tools/`: Windows/Linux helpers for `.adp` file association

## Development

Install dependencies:

```bash
npm install
```

Run tests:

```bash
npm test
```

Run the app in development:

```bash
npm start
```

Build renderer assets:

```bash
npm run build
```

Package Linux builds (AppImage, `.deb`, `.rpm`, `.pacman`):

```bash
npm run package:linux
```

Package Windows builds (installer, portable `.exe`, `.zip`):

```bash
npm run package:win
```

## Releases

GitHub Actions workflow: `.github/workflows/release.yml`

Build targets:

- Linux AppImage, `.deb`, `.rpm`, `.pacman` (`ubuntu-latest`)
- Windows installer, portable `.exe`, and `.zip` (`windows-latest`)

Typical release flow:

1. Create and push a version tag (for example `v0.5.0`)
2. Let GitHub Actions build artifacts
3. Download release assets from the tagged GitHub release

The workflow also supports manual runs via `workflow_dispatch`.

## Validation Status

Tests and the renderer build run in CI on every push and pull request (`.github/workflows/ci.yml`), and again before packaging on release tags.

## File Association Helpers

Tagged releases include optional `.adp` association helpers:

- `tools/windows/register-adp-file-association.reg`: user-level Windows registry template
- `tools/linux/register-adp-file-association.sh`: user-local MIME/desktop registration for an AppImage path

## Important Notes

- AsciiDoc language support depends on `asciidoctor.js` capabilities.
- PDF export is Chromium print-based and is not equivalent to `asciidoctor-pdf`.
- Windows packaging from Linux requires `wine` (or a Windows runner).
- Linux AppImage can require FUSE 2 runtime support (for Ubuntu 24.04 this is typically `libfuse2t64`).
- `.adp` file-association scripts are path-based and must be rerun if the app path changes.

## License and Credits

Developed and maintained by Kim Schulz.

Licensed under MIT. Contributions are welcome.
