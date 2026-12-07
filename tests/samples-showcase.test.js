import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  disposeRenderWorker,
  renderPreviewDocument,
  runRenderJobForTests
} from "../electron/asciidoc.js";

test.after(() => disposeRenderWorker());

const samplesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "samples");

async function renderShowcase() {
  const source = await fs.readFile(path.join(samplesDir, "testdoc.adoc"), "utf8");
  const result = await runRenderJobForTests(
    "renderPreviewBody",
    source,
    path.join(samplesDir, "testdoc.adoc"),
    { baseDir: samplesDir, backend: "html5", standalone: true }
  );
  return result;
}

test("the samples showcase renders with no diagnostics", async () => {
  const { diagnostics } = await renderShowcase();
  assert.deepEqual(diagnostics, []);
});

test("the samples showcase exercises the full construct matrix", async () => {
  const { body } = await renderShowcase();

  // Document structure
  assert.match(body, /<h1[^>]*class="sect0[^"]*"[^>]*>Part I: The Siege/, "part division");
  assert.match(body, /openblock partintro/, "part intro");
  assert.match(body, /class="discrete"/, "discrete heading");

  // Admonitions and callouts
  assert.match(body, /admonitionblock important/, "IMPORTANT admonition");
  assert.match(body, /fa icon-important/, "font icon admonition");

  // Lists of every style
  assert.match(body, /qlist qanda/, "qanda list");
  assert.match(body, /dlist glossary/, "glossary list");
  assert.match(body, /hdlist/, "horizontal definition list");
  assert.match(body, /olist upperroman/, "upperroman ordered list");
  assert.match(body, /ulist checklist/, "checklist");

  // Delimited blocks
  assert.match(body, /literalblock/, "literal block");
  assert.match(body, /language-js/, "fenced code block");
  assert.match(body, /<details/, "collapsible block");
  assert.match(body, /<summary/, "collapsible summary");
  assert.doesNotMatch(body, /very unreliable interview/, "block comment stripped");
  assert.match(body, /dashed #e06c6c/, "passthrough block");

  // Includes with tags and leveloffset
  assert.match(body, /unvalidated input underneath/, "include by tag");
  assert.match(body, /<h3[^>]*id="_recovered_chapter_fragment"/, "include with leveloffset");

  // Tables
  assert.match(body, /<td[^>]*>\s*<div class="content">/, "table cell with block content");
  assert.match(body, /stripes-even/, "table stripes");

  // Media and diagrams
  assert.match(body, /width="24"/, "inline image");
  assert.match(body, /equipment\.png/, "block image");
  assert.equal((body.match(/mermaid-block/g) || []).length, 2, "two mermaid placeholders");
  assert.match(body, /sequenceDiagram/, "mermaid sequence diagram");
  assert.match(body, /mscgen-block/, "MSC diagram");

  // Inline mechanics
  assert.match(body, /first line,<br>/, "inline line break");
  assert.match(body, /\*not bold\*/, "escaped markup");
  assert.doesNotMatch(body, /not bold\\\*/, "escape leaves no stray backslash");
});

test("the showcase math typesets through KaTeX with servable fonts", async () => {
  const source = await fs.readFile(path.join(samplesDir, "testdoc.adoc"), "utf8");
  const { body, styles } = await renderPreviewDocument(
    source,
    path.join(samplesDir, "testdoc.adoc"),
    { baseDir: samplesDir, backend: "html5", resolvePreviewAssets: true }
  );

  // Two parseable blocks (stem + latexmath) render typeset math; the
  // deliberately unparseable block keeps its delimited source.
  assert.match(body, /katex-display/, "math is typeset");
  assert.equal((body.match(/katex-display/g) || []).length, 2, "exactly the two valid blocks");
  assert.match(body, /\\frac\{energy\{/, "invalid TeX falls back to source");
  // Live-preview styles serve the vendored fonts over the asset scheme.
  assert.match(styles, /KaTeX/, "KaTeX stylesheet injected");
  assert.match(styles, /adoc-asset:\/\/local\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+/, "font URLs servable");
  assert.ok(!styles.includes("data:font/woff2"), "preview uses scheme fonts, not inlined bytes");

  // The export path (no resolvePreviewAssets) inlines the fonts instead,
  // so a standalone HTML file keeps its math fonts.
  const exportResult = await renderPreviewDocument(
    source,
    path.join(samplesDir, "testdoc.adoc"),
    { baseDir: samplesDir, backend: "html5" }
  );
  assert.ok(exportResult.styles.includes("data:font/woff2"), "export inlines font faces");
  assert.ok(!exportResult.styles.includes("adoc-asset://local/"), "export carries no app-scheme URLs");
});
