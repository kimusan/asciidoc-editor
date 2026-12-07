// Vendors KaTeX for offline math rendering inside the app.
//
// KaTeX stays a devDependency (it already ships as a transitive dep of
// mermaid; the explicit entry pins the version we vendor). The build copies
// the UMD bundle for main-process use, the stylesheet, and the woff2 fonts
// into electron/vendor/katex/ (gitignored, regenerated on every build; the
// asar "files" list already includes electron/**).
//
// Math is rendered server-side with katex.renderToString in the main
// process (electron/stem-renderer.js), so no script runs in the preview
// iframe. The stylesheet's woff2 url() references are rewritten to
// adoc-asset:// URLs at load time, pointing at the vendored font files.

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const sourceDir = path.join(root, "node_modules", "katex", "dist");
const vendorDir = path.join(root, "electron", "vendor", "katex");

await fs.mkdir(path.join(vendorDir, "fonts"), { recursive: true });

// The repo root package.json is "type": "module"; without this marker Node
// would load the vendored UMD as ESM, skipping its module.exports branch.
await fs.writeFile(
  path.join(vendorDir, "package.json"),
  JSON.stringify({ type: "commonjs" }, null, 2) + "\n",
  "utf8"
);

await fs.copyFile(
  path.join(sourceDir, "katex.js"),
  path.join(vendorDir, "katex.js")
);
await fs.copyFile(
  path.join(sourceDir, "katex.min.css"),
  path.join(vendorDir, "katex.min.css")
);

// Only the woff2 faces are vendored: the stylesheet lists woff2 first, so
// the browser never requests the ttf/woff fallbacks while woff2 resolves.
const fontFiles = (await fs.readdir(path.join(sourceDir, "fonts")))
  .filter((name) => name.endsWith(".woff2"));
for (const name of fontFiles) {
  await fs.copyFile(
    path.join(sourceDir, "fonts", name),
    path.join(vendorDir, "fonts", name)
  );
}

console.log(`vendored katex: ${fontFiles.length} woff2 fonts + bundle + stylesheet`);
