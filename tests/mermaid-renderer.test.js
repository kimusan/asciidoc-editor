import test from "node:test";
import assert from "node:assert/strict";
import {
  substituteCachedDiagrams,
  substituteMermaidDiagrams,
  flushPendingDiagrams,
  __setRenderWindowFactoryForTests,
  __setWindowLoadTimeoutMsForTests,
  __resetMermaidRendererForTests
} from "../electron/mermaid-renderer.js";

// The renderer needs a live Electron BrowserWindow, which unit tests do not
// have: the factory seam returns window-like fakes. Every test resets the
// module state (cache, queue, window) so order does not matter.

const GOOD_SOURCE = "flowchart TD\n  A --> B\n";
const BAD_SOURCE = "this is not a diagram\n";

function docWith(encodedSource) {
  return `<div class="imageblock mermaid-block" data-mermaid-source="${encodedSource}"></div>`;
}

function fakeWindow({ loadFileResult, executeResult } = {}) {
  const window = {
    destroyed: false,
    isDestroyed() {
      return window.destroyed;
    },
    destroy() {
      window.destroyed = true;
    },
    loadFile() {
      return loadFileResult ?? Promise.resolve();
    },
    webContents: {
      executeJavaScript() {
        if (executeResult instanceof Error) {
          return Promise.reject(executeResult);
        }
        return Promise.resolve(executeResult);
      }
    }
  };
  return window;
}

function within(promise, ms, label) {
  // The ref'd timer is essential on Node 22: every timer inside the
  // renderer module is unref'd (it must not hold the app open), so
  // without this handle the event loop drains mid-await and the test
  // runner cancels pending tests with "Promise resolution is still
  // pending but the event loop has already resolved".
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error(`${label} did not settle within ${ms}ms`)), ms);
    })
  ]);
}

test.afterEach(() => {
  __resetMermaidRendererForTests();
});

test("cached-only substitution keeps placeholders for uncached diagrams and reports them pending", () => {
  const html = docWith(encodeURIComponent(GOOD_SOURCE));
  const { html: out, pendingCount } = substituteCachedDiagrams(html, { colorScheme: "dark" });
  assert.equal(pendingCount, 1);
  assert.ok(out.includes("mermaid-block"), "placeholder must survive until the diagram renders");
});

test("a stalled render-window page load is bounded: flush resolves, destroys the window, and does not poison the cache", async () => {
  __setWindowLoadTimeoutMsForTests(60);
  // The stall must be a promise we can settle ourselves: a promise that
  // never resolves trips the test runner's pending-promise detection on
  // CI ("Promise resolution is still pending but the event loop has
  // already resolved") and cascades into every later test in the file.
  let settleStalledLoad;
  const stalledLoad = new Promise((resolve) => {
    settleStalledLoad = resolve;
  });
  const window = fakeWindow({ loadFileResult: stalledLoad });
  __setRenderWindowFactoryForTests(() => window);

  const html = docWith(encodeURIComponent(GOOD_SOURCE));
  substituteCachedDiagrams(html, { colorScheme: "dark" });

  const rendered = await within(flushPendingDiagrams(), 2_000, "flush with stalled loadFile");
  settleStalledLoad();
  assert.equal(rendered, 0, "nothing may be cached when the window never loaded");
  assert.equal(window.destroyed, true, "the stalled window must be destroyed so the next render retries");

  // The failed attempt must not be cached: a later flush (window healthy
  // again) retries and succeeds.
  const healthy = fakeWindow({ executeResult: { svg: "<svg>ok</svg>" } });
  __setRenderWindowFactoryForTests(() => healthy);
  const renderedAgain = await within(flushPendingDiagrams(), 2_000, "retry flush");
  assert.equal(renderedAgain, 1);
});

test("a successful background render lands in the cache and the next substitution embeds the SVG", async () => {
  __setRenderWindowFactoryForTests(() => fakeWindow({ executeResult: { svg: "<svg>diagram</svg>" } }));

  const html = docWith(encodeURIComponent(GOOD_SOURCE));
  const first = substituteCachedDiagrams(html, { colorScheme: "dark" });
  assert.equal(first.pendingCount, 1);
  assert.ok(!first.html.includes("<svg"), "first paint must not wait for the diagram");

  const rendered = await within(flushPendingDiagrams(), 2_000, "flush");
  assert.equal(rendered, 1);

  const second = substituteCachedDiagrams(html, { colorScheme: "dark" });
  assert.equal(second.pendingCount, 0);
  assert.ok(second.html.includes("<svg>diagram</svg>"), "cached SVG must be substituted");
});

test("shim-reported parse errors are cached and surface as warning admonitions", async () => {
  __setRenderWindowFactoryForTests(() => fakeWindow({ executeResult: { error: "unknown diagram type" } }));

  const html = docWith(encodeURIComponent(BAD_SOURCE));
  substituteCachedDiagrams(html, { colorScheme: "light" });

  const rendered = await within(flushPendingDiagrams(), 2_000, "flush with parse error");
  assert.equal(rendered, 1, "a resolved parse error counts as a landed result");

  const second = substituteCachedDiagrams(html, { colorScheme: "light" });
  assert.equal(second.pendingCount, 0);
  assert.ok(second.html.includes("mermaid-error"), "the cached error must render as a warning");
});

test("concurrent flush callers share one run", async () => {
  let releases = 0;
  const window = fakeWindow({
    executeResult: new Promise((resolve) => {
      // Resolve on the next macrotask; both flush callers must join the
      // same in-flight run rather than queuing a second window render.
      setImmediate(() => {
        releases += 1;
        resolve({ svg: "<svg>once</svg>" });
      });
    })
  });
  __setRenderWindowFactoryForTests(() => window);

  const html = docWith(encodeURIComponent(GOOD_SOURCE));
  substituteCachedDiagrams(html, { colorScheme: "dark" });

  const [a, b] = await Promise.all([
    within(flushPendingDiagrams(), 2_000, "flush a"),
    within(flushPendingDiagrams(), 2_000, "flush b")
  ]);
  assert.equal(a, 1);
  assert.equal(b, 1);
  assert.equal(releases, 1, "the diagram must render exactly once");
});

test("blocking substitution (print/export path) renders everything before returning", async () => {
  __setRenderWindowFactoryForTests(() => fakeWindow({ executeResult: { svg: "<svg>full</svg>" } }));

  const html = docWith(encodeURIComponent(GOOD_SOURCE));
  const out = await within(substituteMermaidDiagrams(html, { colorScheme: "light" }), 2_000, "blocking substitution");
  assert.ok(out.includes("<svg>full</svg>"), "export output must contain the real diagram");
});
