import test from "node:test";
import assert from "node:assert/strict";
import {
  documentHasStemBlocks,
  getStemStyles,
  resetStemRendererForTests,
  substituteStemBlocks
} from "../electron/stem-renderer.js";
import { resolveAssetRequest } from "../electron/preview-assets.js";
import path from "node:path";

function stemBlock(tex, delimiter = "stem") {
  const open = delimiter === "latexmath" ? "\\[" : "\\$";
  const close = delimiter === "latexmath" ? "\\]" : "\\$";
  return `<div class="stemblock src-line-4">\n<div class="content">${open}${tex}${close}\n</div>\n</div>`;
}

test.after(() => resetStemRendererForTests());

test("substituteStemBlocks typesets a stem block and keeps the sync roles", () => {
  const html = `<p>before</p>${stemBlock("\\sqrt{x^2 + y^2} = r")}<p>after</p>`;
  const result = substituteStemBlocks(html);

  assert.ok(result.includes("katex-display"), "renders display math");
  assert.ok(result.includes('class="stemblock src-line-4"'), "keeps the src-line role for scroll sync");
  assert.ok(!result.includes("\\$"), "delimiters are consumed");
  assert.ok(result.includes("<p>before</p>") && result.includes("<p>after</p>"), "surrounding blocks untouched");
});

test("substituteStemBlocks typesets a latexmath block", () => {
  const html = stemBlock("C = \\alpha + \\beta^2", "latexmath");
  const result = substituteStemBlocks(html);

  assert.ok(result.includes("katex-display"));
  assert.ok(!result.includes("\\["));
});

test("substituteStemBlocks leaves unparseable TeX as readable source", () => {
  for (const tex of ["\\frac{x{", "\\unknowncommand{x}"]) {
    const html = stemBlock(tex);
    const result = substituteStemBlocks(html);
    assert.equal(result, html, `keeps source for ${tex}`);
  }
});

test("substituteStemBlocks leaves non-math stemblocks alone", () => {
  const html = `<div class="stemblock src-line-2">\n<div class="content">no delimiters here\n</div>\n</div>`;
  assert.equal(substituteStemBlocks(html), html);
});

test("substituteStemBlocks is a no-op without stemblocks", () => {
  const html = "<p>plain document</p>";
  assert.equal(substituteStemBlocks(html), html);
  assert.equal(documentHasStemBlocks(html), false);
});

test("getStemStyles rewrites woff2 fonts to servable asset URLs", async () => {
  const css = await getStemStyles({ inline: false });

  assert.ok(css.includes("katex"), "is the KaTeX stylesheet");
  const urls = css.match(/adoc-asset:\/\/local\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+/g) ?? [];
  assert.ok(urls.length >= 20, "all woff2 faces rewritten");
  const resolved = resolveAssetRequest(urls[0]);
  assert.ok(resolved && resolved.endsWith(".woff2"), "URLs decode back to font files");
  assert.ok(path.isAbsolute(resolved), "fonts resolve to an absolute path");
  assert.ok(!/url\(fonts\/KaTeX[^)]*\.woff2\)/.test(css), "no bare woff2 refs remain");
});

test("getStemStyles inlines woff2 fonts as data URIs for standalone exports", async () => {
  const css = await getStemStyles({ inline: true });

  assert.ok(css.includes("katex"), "is the KaTeX stylesheet");
  assert.ok(!css.includes("adoc-asset://"), "no app-scheme URLs leak into exports");
  const dataUris = css.match(/url\(data:font\/woff2;base64,[A-Za-z0-9+/=]+\)/g) ?? [];
  assert.ok(dataUris.length >= 20, "all woff2 faces inlined");
});
