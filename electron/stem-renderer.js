// Renders [stem], [latexmath], and [asciimath] blocks to typeset math.
//
// The worker passes math blocks through with their delimiters intact
// (\$...\$ for stem/asciimath, \[...\] for latexmath) because no math
// engine is wired up on that side. This module finishes the job in the
// main process: it extracts the TeX from each stemblock, renders it with
// the vendored KaTeX bundle (server-side, no scripts in the preview
// iframe), and swaps the delimited source for the typeset markup.
//
// A block whose TeX does not parse is left exactly as the worker emitted
// it: AsciiMath-dialect stem blocks (sqrt(x) rather than \sqrt{x}) stay
// readable as source instead of turning into a red error glyph. Inline
// math (stem:[...] and \(...\) in paragraph text) is deliberately out of
// scope: the emitted \$ delimiters are indistinguishable from escaped
// dollar signs ("\$5 and \$10"), so rewriting them would eat prose.

import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { encodeAssetUrl } from "./preview-assets.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// One stemblock: keep the outer div and its src-line-N role (scroll sync
// maps preview elements to source lines through those roles), replace
// only the content div's delimited source with the typeset span.
const STEM_BLOCK_PATTERN = /(<div class="stemblock[^"]*"[^>]*>\s*<div class="content">)([\s\S]*?)(<\/div>\s*<\/div>)/g;

const DELIMITERS = [
  { open: "\\$", close: "\\$", displayMode: true },
  { open: "\\[", close: "\\]", displayMode: true }
];

let katexModule = null;

function loadKatex() {
  if (katexModule) {
    return katexModule;
  }
  const require = createRequire(import.meta.url);
  // Vendored CJS build, not the node_modules package: the app ships only
  // electron/vendor/katex, keeping the 3MB dist tree out of the asar. The
  // minified UMD (katex.min.js) is deliberately NOT used: its CJS interop
  // tail is broken and exports an empty object under require.
  katexModule = require(path.join(__dirname, "vendor", "katex", "katex.js"));
  return katexModule;
}

export function documentHasStemBlocks(html) {
  return html.includes("stemblock");
}

export function substituteStemBlocks(html) {
  if (!documentHasStemBlocks(html)) {
    return html;
  }
  const katex = loadKatex();
  return html.replace(STEM_BLOCK_PATTERN, (block, openTag, source, closeTag) => {
    const trimmed = source.trim();
    for (const delimiter of DELIMITERS) {
      if (trimmed.startsWith(delimiter.open) && trimmed.endsWith(delimiter.close)) {
        const tex = trimmed.slice(delimiter.open.length, trimmed.length - delimiter.close.length);
        try {
          const rendered = katex.renderToString(tex, {
            displayMode: delimiter.displayMode,
            throwOnError: true,
            output: "html"
          });
          return `${openTag}${rendered}${closeTag}`;
        } catch {
          // Unparseable TeX: keep the delimited source, as before.
          return block;
        }
      }
    }
    return block;
  });
}

let vendoredStylesCache = new Map();

function readStylesheet() {
  return fs.readFile(path.join(__dirname, "vendor", "katex", "katex.min.css"), "utf8");
}

function rewriteWoff2Urls(css, rewrite) {
  // Only the woff2 faces: the stylesheet lists them first, so the browser
  // never requests the ttf/woff fallbacks while woff2 resolves. Bare
  // fallback refs stay behind untouched and unfetched.
  const fontsDir = path.join(__dirname, "vendor", "katex", "fonts");
  return css.replace(/url\((fonts\/[A-Za-z0-9_-]+\.woff2)\)/g, (_match, fontPath) => {
    return `url(${rewrite(path.join(fontsDir, path.basename(fontPath)))})`;
  });
}

// Preview (scheme URLs) and export (data URIs) variants are each built
// once and cached. Exports must be standalone: an adoc-asset:// URL is
// meaningless outside the app, so their fonts are inlined as base64.
export function getStemStyles({ inline = false } = {}) {
  if (!vendoredStylesCache) {
    vendoredStylesCache = new Map();
  }
  const cacheKey = inline ? "inline" : "scheme";
  if (vendoredStylesCache.has(cacheKey)) {
    return vendoredStylesCache.get(cacheKey);
  }
  const promise = (async () => {
    const css = await readStylesheet();
    if (!inline) {
      return rewriteWoff2Urls(css, (fontPath) => encodeAssetUrl(path.dirname(fontPath), path.basename(fontPath)));
    }
    const faces = await Promise.all(
      [...css.matchAll(/fonts\/([A-Za-z0-9_-]+\.woff2)/g)].map(async (match) => {
        const bytes = await fs.readFile(path.join(__dirname, "vendor", "katex", "fonts", match[1]));
        return [match[1], `data:font/woff2;base64,${bytes.toString("base64")}`];
      })
    );
    const dataUris = new Map(faces);
    return rewriteWoff2Urls(css, (fontPath) => dataUris.get(path.basename(fontPath)));
  })();
  vendoredStylesCache.set(cacheKey, promise);
  return promise;
}

// Test seam: drop caches so tests can re-run against fresh state.
export async function resetStemRendererForTests() {
  katexModule = null;
  vendoredStylesCache = null;
}