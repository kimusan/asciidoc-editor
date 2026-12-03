// Mermaid diagram renderer: a hidden, sandboxed BrowserWindow that loads
// the vendored shim page (electron/vendor/mermaid-render.html) and renders
// diagram sources to SVG strings.
//
// Mermaid needs a real DOM with text measurement (getBBox/getComputedStyle)
// for layout, which neither the worker's linkedom nor any pure-JS DOM can
// provide — hence the hidden window on the main process. The window is
// created lazily on the first diagram and destroyed after an idle period:
// a window kept alive forever would keep window-all-closed from firing,
// stranding the app process after the user closes the last editor window.
//
// Two hard rules learned from the 1.0.0 Windows hang:
//
// 1. Every await in here must be bounded. Window creation and page load
//    are raced against a timeout: an unbounded loadFile wedged the whole
//    preview pipeline (the boot render awaits diagram substitution),
//    surfacing as a permanent "Rendering preview" with a blank pane on
//    machines where the hidden window's first navigation stalls.
// 2. The live preview must not wait for diagrams at all.
//    substituteCachedDiagrams() swaps in whatever is already rendered,
//    queues the rest, and returns immediately; flushPendingDiagrams()
//    renders the queue in the background and the caller nudges the
//    renderer to re-render once results land (the next substitution is
//    cache-fast). Blocking substitution stays for print/export, whose
//    output files must be complete.

import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  extractMermaidSources,
  applyMermaidDiagrams,
  mermaidThemeForColorScheme
} from "./mermaid-html.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHIM_PAGE_PATH = path.join(__dirname, "vendor", "mermaid-render.html");
const WINDOW_IDLE_DESTROY_MS = 90_000;
const RENDER_TIMEOUT_MS = 10_000;
const DEFAULT_WINDOW_LOAD_TIMEOUT_MS = 10_000;

let windowLoadTimeoutMs = DEFAULT_WINDOW_LOAD_TIMEOUT_MS;
let windowFactory = null; // test seam

let renderWindow = null;
let renderWindowReady = null;
let idleTimer = null;

// Rendered diagrams keyed by theme + encoded source. Shim-reported parse
// errors are cached too — they are deterministic per source. Infrastructure
// failures (window load, render timeout) are NOT cached, so later renders
// retry them once the underlying stall clears.
const diagramCache = new Map();

// Sources seen by substituteCachedDiagrams that were not in the cache yet.
const pendingQueue = [];
let flushRun = null;

function cacheKey(encodedSource, theme) {
  return crypto.createHash("sha256")
    .update(theme)
    .update("\0")
    .update(encodedSource)
    .digest("hex");
}

function timeoutPromise(ms, message) {
  return new Promise((_, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    timer.unref?.();
  });
}

function scheduleIdleDestroy() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (renderWindow && !renderWindow.isDestroyed()) {
      renderWindow.destroy();
    }
    renderWindow = null;
    renderWindowReady = null;
  }, WINDOW_IDLE_DESTROY_MS);
  // Never hold the app open just for the render window.
  idleTimer.unref?.();
}

function resetRenderWindow(window) {
  try {
    if (window && !window.isDestroyed()) {
      window.destroy();
    }
  } catch {
    // Destroying an already-gone window must not mask the original error.
  }
  if (renderWindow === window) {
    renderWindow = null;
    renderWindowReady = null;
  }
}

async function createRenderWindow() {
  if (windowFactory) {
    return windowFactory();
  }
  const { BrowserWindow } = await import("electron");
  return new BrowserWindow({
    show: false,
    webPreferences: {
      // No node access, no remote content: the page only ever runs the
      // vendored mermaid bundle against diagram text.
      sandbox: true,
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false
    }
  });
}

// Creates (once) and returns the shim page promise. Consecutive callers
// share the same load; a crashed, destroyed, or stalled window resets it.
// The page load is raced against a timeout so a stuck navigation can never
// wedge a render forever.
async function getRenderWindow() {
  if (renderWindowReady) {
    return renderWindowReady;
  }

  const window = await createRenderWindow();
  renderWindow = window;

  renderWindowReady = (async () => {
    await Promise.race([
      window.loadFile(SHIM_PAGE_PATH),
      timeoutPromise(
        windowLoadTimeoutMs,
        `Mermaid render window failed to load within ${Math.round(windowLoadTimeoutMs / 1000)}s`
      )
    ]);
    return window;
  })().catch((error) => {
    resetRenderWindow(window);
    throw error;
  });

  return renderWindowReady;
}

// Renders one diagram in the shim window. Resolves with { svg } or — for a
// diagram the shim could not parse — { error }; rejects only on
// infrastructure failures (window problems, timeout), which must not be
// cached so later renders retry them.
async function renderSvgInWindow(window, encodedSource, theme) {
  const source = decodeURIComponent(encodedSource);
  const script = `window.__renderMermaid(${JSON.stringify(source)}, ${JSON.stringify(theme)})`;
  const result = await Promise.race([
    window.webContents.executeJavaScript(script, false),
    timeoutPromise(RENDER_TIMEOUT_MS, "Mermaid render timed out")
  ]);

  if (!result || typeof result !== "object") {
    throw new Error("Mermaid renderer returned no result");
  }
  if (typeof result.svg === "string" && result.svg.includes("<svg")) {
    return { svg: result.svg };
  }
  if (typeof result.error === "string" && result.error) {
    return { error: result.error };
  }
  throw new Error("Mermaid renderer returned no SVG");
}

async function renderMermaidSvg(encodedSource, theme) {
  const key = cacheKey(encodedSource, theme);
  const cached = diagramCache.get(key);
  if (cached) {
    return cached;
  }

  const window = await getRenderWindow();
  const result = await renderSvgInWindow(window, encodedSource, theme);
  diagramCache.set(key, result);
  scheduleIdleDestroy();
  return result;
}

// Blocking substitution for print/export output: every diagram is rendered
// (or cached) before the HTML is returned. Failures are per-diagram — a
// broken diagram becomes a warning admonition while the rest of the
// document renders normally.
export async function substituteMermaidDiagrams(html, { colorScheme = "light" } = {}) {
  const sources = extractMermaidSources(html);
  if (sources.length === 0) {
    return html;
  }

  const theme = mermaidThemeForColorScheme(colorScheme);
  const results = new Map();
  for (const source of sources) {
    try {
      results.set(source, await renderMermaidSvg(source, theme));
    } catch (error) {
      results.set(source, { error: error instanceof Error ? error.message : String(error) });
    }
  }

  scheduleIdleDestroy();
  return applyMermaidDiagrams(html, results);
}

// Non-blocking substitution for the live preview: swap in cached diagrams,
// queue the uncached ones, and return immediately. The caller re-renders
// when flushPendingDiagrams() has produced new results.
export function substituteCachedDiagrams(html, { colorScheme = "light" } = {}) {
  const sources = extractMermaidSources(html);
  if (sources.length === 0) {
    return { html, pendingCount: 0 };
  }

  const theme = mermaidThemeForColorScheme(colorScheme);
  const results = new Map();
  let pendingCount = 0;
  for (const source of sources) {
    const cached = diagramCache.get(cacheKey(source, theme));
    if (cached) {
      results.set(source, cached);
    } else {
      pendingCount += 1;
      const key = cacheKey(source, theme);
      if (!pendingQueue.some((entry) => entry.key === key)) {
        pendingQueue.push({ key, source, theme });
      }
    }
  }

  if (results.size > 0) {
    html = applyMermaidDiagrams(html, results);
  }
  return { html, pendingCount };
}

// Renders everything queued by substituteCachedDiagrams. Concurrent callers
// share one run. Resolves with the number of NEWLY cached results (a shim
// parse error counts — the preview should re-render to show the warning);
// 0 means nothing landed, so the caller should not trigger a re-render and
// the queue stays retriable by the next render.
export function flushPendingDiagrams() {
  if (flushRun) {
    return flushRun;
  }

  flushRun = (async () => {
    let rendered = 0;
    const failed = [];
    while (pendingQueue.length > 0) {
      const batch = pendingQueue.splice(0);
      for (const entry of batch) {
        if (diagramCache.has(entry.key)) {
          continue;
        }
        try {
          await renderMermaidSvg(entry.source, entry.theme);
          rendered += 1;
        } catch {
          // Infrastructure failure: keep the entry retriable — the next
          // render's substitution sees it still pending and its flush
          // tries again once the stall clears.
          failed.push(entry);
        }
      }
    }
    pendingQueue.push(...failed);
    scheduleIdleDestroy();
    return rendered;
  })().finally(() => {
    flushRun = null;
  });

  return flushRun;
}

// Test/shutdown hook: destroys the hidden window immediately.
export function disposeMermaidRenderer() {
  clearTimeout(idleTimer);
  if (renderWindow && !renderWindow.isDestroyed()) {
    renderWindow.destroy();
  }
  renderWindow = null;
  renderWindowReady = null;
  pendingQueue.length = 0;
  flushRun = null;
}

// Test seams: the renderer depends on a live Electron BrowserWindow, which
// unit tests do not have. The factory returns a window-like object with
// loadFile / webContents.executeJavaScript / destroy / isDestroyed.
export function __setRenderWindowFactoryForTests(factory) {
  windowFactory = factory;
}

export function __setWindowLoadTimeoutMsForTests(ms) {
  windowLoadTimeoutMs = ms;
}

export function __resetMermaidRendererForTests() {
  diagramCache.clear();
  pendingQueue.length = 0;
  flushRun = null;
  windowFactory = null;
  windowLoadTimeoutMs = DEFAULT_WINDOW_LOAD_TIMEOUT_MS;
  clearTimeout(idleTimer);
  if (renderWindow && !renderWindow.isDestroyed()) {
    renderWindow.destroy();
  }
  renderWindow = null;
  renderWindowReady = null;
}
