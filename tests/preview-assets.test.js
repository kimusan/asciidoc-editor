import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  ASSET_SCHEME,
  decodeAssetUrl,
  encodeAssetUrl,
  resolveAssetRequest,
  resolvePreviewBaseDir,
  rewritePreviewAssets
} from "../electron/preview-assets.js";

const DOC_DIR = path.join(path.sep === "/" ? "/tmp" : "C:\\tmp", "docs", "project");

test("encodeAssetUrl and decodeAssetUrl round-trip a nested target", () => {
  const url = encodeAssetUrl(DOC_DIR, "images/potion.png");
  assert.ok(url.startsWith(`${ASSET_SCHEME}://local/`));
  assert.equal(resolveAssetRequest(url), path.resolve(DOC_DIR, "images/potion.png"));
  const decoded = decodeAssetUrl(url);
  assert.ok(decoded && path.isAbsolute(decoded.directory));
  assert.equal(path.resolve(decoded.directory, decoded.target), path.resolve(DOC_DIR, "images/potion.png"));
});

test("encodeAssetUrl round-trips directories with spaces and unicode", () => {
  const dir = path.join(path.dirname(DOC_DIR), "My Documents", "témoignages");
  const url = encodeAssetUrl(dir, "wolpertinger.jpg");
  assert.equal(resolveAssetRequest(url), path.resolve(dir, "wolpertinger.jpg"));
});

test("encodeAssetUrl resolves traversal targets against the base dir", () => {
  const url = encodeAssetUrl(DOC_DIR, path.join("..", "shared", "logo.svg"));
  assert.equal(resolveAssetRequest(url), path.resolve(DOC_DIR, "..", "shared", "logo.svg"));
  // Backslash targets keep Windows semantics on Windows and stay a single
  // opaque filename elsewhere; either way the URL must round-trip exactly.
  const backslash = "..\\shared\\logo.svg";
  assert.equal(resolveAssetRequest(encodeAssetUrl(DOC_DIR, backslash)), path.resolve(DOC_DIR, backslash));
});

test("encodeAssetUrl encodes an absolute target under its own directory", () => {
  const absolute = path.join(path.sep === "/" ? "/srv" : "D:\\srv", "assets", "map.png");
  const url = encodeAssetUrl(DOC_DIR, absolute);
  assert.equal(resolveAssetRequest(url), absolute);
});

test("decodeAssetUrl rejects malformed URLs", () => {
  assert.equal(decodeAssetUrl("https://local/x"), null);
  assert.equal(decodeAssetUrl(`${ASSET_SCHEME}://elsewhere/x`), null);
  assert.equal(decodeAssetUrl(`${ASSET_SCHEME}://local/onlydir`), null);
  assert.equal(decodeAssetUrl(`${ASSET_SCHEME}://local/bm90LWFic29sdXRl/${ASSET_SCHEME}/../etc`), null);
});

test("resolveAssetRequest rejects absolute targets smuggled into the path", () => {
  const dir = Buffer.from(DOC_DIR).toString("base64url");
  const absolute = Buffer.from(path.sep === "/" ? "/etc/passwd" : "C:\\Windows\\system.ini").toString("base64url");
  assert.equal(resolveAssetRequest(`${ASSET_SCHEME}://local/${dir}/${absolute}`), null);
});

test("rewritePreviewAssets rebinds relative media, leaves everything else", () => {
  const html = [
    `<img src="images/potion.png" alt="potion">`,
    `<img src='../shared/logo.svg' alt='logo'>`,
    `<video src="trailer.mp4" poster="poster.jpg"></video>`,
    `<audio src="chime.ogg"></audio>`,
    `<source src="clip.webm">`,
    `<img src="https://example.com/remote.png">`,
    `<img src="data:image/png;base64,AAAA">`,
    `<a href="chapter.adoc">link</a>`,
    `<img src="C:\\Users\\kim\\local.png">`
  ].join("\n");
  const rewritten = rewritePreviewAssets(html, DOC_DIR);

  assert.match(rewritten, new RegExp(`img src="${ASSET_SCHEME}://local/[^"]*"`));
  assert.ok(rewritten.includes(`src="${encodeAssetUrl(DOC_DIR, "images/potion.png")}"`));
  assert.ok(rewritten.includes(`src="${encodeAssetUrl(DOC_DIR, "../shared/logo.svg")}"`));
  assert.ok(rewritten.includes(`src="${encodeAssetUrl(DOC_DIR, "trailer.mp4")}"`));
  assert.ok(rewritten.includes(`poster="${encodeAssetUrl(DOC_DIR, "poster.jpg")}"`));
  assert.ok(rewritten.includes(`src="${encodeAssetUrl(DOC_DIR, "chime.ogg")}"`));
  assert.ok(rewritten.includes(`src="${encodeAssetUrl(DOC_DIR, "clip.webm")}"`));
  assert.ok(rewritten.includes('src="https://example.com/remote.png"'));
  assert.ok(rewritten.includes('src="data:image/png;base64,AAAA"'));
  assert.ok(rewritten.includes('<a href="chapter.adoc">link</a>'));
  const localDrive = encodeAssetUrl(DOC_DIR, "C:\\Users\\kim\\local.png");
  assert.ok(rewritten.includes(`src="${localDrive}"`));
  assert.equal(resolveAssetRequest(localDrive), path.resolve(DOC_DIR, "C:\\Users\\kim\\local.png"));
});

test("rewritePreviewAssets decodes entities in targets", () => {
  const html = `<img src="my images/a &amp; b.png">`;
  const rewritten = rewritePreviewAssets(html, DOC_DIR);
  const url = encodeAssetUrl(DOC_DIR, "my images/a & b.png");
  assert.ok(rewritten.includes(`src="${url}"`));
  assert.equal(resolveAssetRequest(url), path.resolve(DOC_DIR, "my images/a & b.png"));
});

test("rewritePreviewAssets ignores script and iframe sources", () => {
  const html = `<script src="evil.js"></script><iframe src="page.html"></iframe>`;
  assert.equal(rewritePreviewAssets(html, DOC_DIR), html);
});

test("rewritePreviewAssets leaves html untouched without a base dir", () => {
  const html = `<img src="x.png">`;
  assert.equal(rewritePreviewAssets(html, null), html);
  assert.equal(rewritePreviewAssets(html, ""), html);
});

test("resolvePreviewBaseDir mirrors the worker's base_dir logic", () => {
  assert.equal(resolvePreviewBaseDir("/docs/project/main.adoc", null), "/docs/project");
  assert.equal(resolvePreviewBaseDir("/docs/project/main.adoc", "/docs"), "/docs");
  assert.equal(resolvePreviewBaseDir(null, null), process.cwd());
});
