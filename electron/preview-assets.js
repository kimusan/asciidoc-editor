import path from "node:path";

// The live preview renders into a sandboxed srcdoc iframe, so relative
// image/video/audio targets resolve against the app's own location instead
// of the document's folder. This module rewrites document-relative media
// targets in the preview body to adoc-asset:// URLs, which the main process
// serves from disk. Exports (HTML, PDF, DocBook) keep their original
// relative targets so the generated files stay portable.
//
// URL shape: adoc-asset://local/<base64url dir>/<base64url target>
// Both the directory and the target ride as opaque base64url segments.
// The directory cannot go in the host (URL hosts are case-insensitive,
// base64 is not) and the target cannot go as a plain path (WHATWG URL
// normalization collapses dot segments even when percent-encoded, which
// would silently redirect traversal targets). Each open document encodes
// its own directory, so tabs in different folders work simultaneously.

export const ASSET_SCHEME = "adoc-asset";
export const ASSET_HOST = "local";

const MEDIA_TAG_PATTERN = /<(img|video|audio|source|track)\b[^>]*>/gi;
const MEDIA_ATTR_PATTERN = /\b(src|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

function isExternalTarget(target) {
  // A single letter before the separator is a Windows drive (C:\...),
  // not a URL scheme; anything longer is http:, data:, mailto:, etc.
  const match = target.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  return Boolean(match && match[1].length > 1);
}

function encodeOpaque(value) {
  return Buffer.from(value, "utf8").toString("base64url");
}

export function encodeAssetUrl(directory, target) {
  const resolved = path.resolve(directory, target);
  return `${ASSET_SCHEME}://${ASSET_HOST}/${encodeOpaque(path.dirname(resolved))}/${encodeOpaque(path.basename(resolved))}`;
}

export function decodeAssetUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== `${ASSET_SCHEME}:` || parsed.hostname !== ASSET_HOST) {
    return null;
  }
  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length !== 2) {
    return null;
  }
  let directory;
  let target;
  try {
    directory = Buffer.from(segments[0], "base64url").toString("utf8");
    target = Buffer.from(segments[1], "base64url").toString("utf8");
  } catch {
    return null;
  }
  if (!directory || !path.isAbsolute(directory) || !target || path.isAbsolute(target)) {
    return null;
  }
  return { directory, target };
}

export function resolveAssetRequest(url) {
  const decoded = decodeAssetUrl(url);
  if (!decoded) {
    return null;
  }
  return path.resolve(decoded.directory, decoded.target);
}

export function resolvePreviewBaseDir(filePath, baseDir = null) {
  // Mirrors the worker's resolveBaseDir so preview assets resolve from the
  // same directory the worker used for include:: and image targets.
  if (baseDir) {
    return baseDir;
  }
  if (!filePath) {
    return process.cwd();
  }
  return path.dirname(filePath);
}

export function rewritePreviewAssets(html, baseDir) {
  if (!html || !baseDir) {
    return html;
  }
  return html.replace(MEDIA_TAG_PATTERN, (tag) =>
    tag.replace(MEDIA_ATTR_PATTERN, (attribute, _name, doubleQuoted, singleQuoted) => {
      const raw = doubleQuoted ?? singleQuoted ?? "";
      const target = raw.replace(/&amp;/g, "&");
      if (!target || target.startsWith("#") || isExternalTarget(target)) {
        return attribute;
      }
      return `${_name}="${encodeAssetUrl(baseDir, target)}"`;
    })
  );
}
