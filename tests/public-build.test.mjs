import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const dist = path.resolve("dist");

async function filesBelow(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((entry) => {
        const target = path.join(directory, entry.name);
        return entry.isDirectory() ? filesBelow(target) : target;
      }),
    )
  ).flat();
}

test("production metadata is neutral and privacy-conscious", async () => {
  const html = await readFile(path.join(dist, "index.html"), "utf8");
  assert.match(html, /<title>NEW YORK \/ 09\.09—09\.13<\/title>/);
  assert.match(html, /A field guide to New York\./);
  assert.match(html, /Content-Security-Policy/);
  assert.doesNotMatch(html, /\b(?:author|creator|analytics|telemetry)\b/i);
});

test("production output contains no maps, local paths, identities, or secret-shaped values", async () => {
  const files = await filesBelow(dist);
  assert.equal(files.some((file) => file.endsWith(".map")), false);

  const textFiles = files.filter((file) => /\.(?:html|js|css|json|webmanifest|svg|txt)$/i.test(file));
  const combined = (await Promise.all(textFiles.map((file) => readFile(file, "utf8")))).join("\n");
  const forbidden = [
    /[A-Za-z]:[\\/]Users[\\/]/i,
    /\/Users\//i,
    /\/home\//i,
    /AKIA[0-9A-Z]{16}/,
    /sk-[A-Za-z0-9_-]{16,}/,
    /gh[pousr]_[A-Za-z0-9_]{20,}/,
    /github_pat_[A-Za-z0-9_]{20,}/,
    /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
  ];

  for (const pattern of forbidden) assert.doesNotMatch(combined, pattern);
});

test("PWA shell is complete, installable, and content-versioned", async () => {
  const files = await filesBelow(dist);
  const relativeFiles = files.map((file) => path.relative(dist, file).split(path.sep).join("/"));
  const generatedBundles = relativeFiles
    .filter((file) => file.startsWith("assets/") && /\.(?:js|css)$/.test(file))
    .map((file) => `/${file}`);
  const serviceWorker = await readFile(path.join(dist, "sw.js"), "utf8");
  const precacheMatch = serviceWorker.match(/const PRECACHE = (\[[\s\S]*?\]);/);

  assert.ok(precacheMatch, "The generated service worker must contain a precache manifest.");
  const precache = JSON.parse(precacheMatch[1]);
  for (const required of [
    "/index.html",
    "/manifest.webmanifest",
    "/icon.png",
    "/apple-touch-icon.png",
    ...generatedBundles,
  ]) {
    assert.ok(precache.includes(required), `${required} must be precached.`);
  }

  assert.ok(generatedBundles.some((file) => file.endsWith(".js")));
  assert.ok(generatedBundles.some((file) => file.endsWith(".css")));
  assert.match(serviceWorker, /const CACHE_NAME = "new-york-app-[a-f0-9]{16}";/);
  assert.match(serviceWorker, /key\.startsWith\(CACHE_PREFIX\) && key !== CACHE_NAME/);
  assert.match(serviceWorker, /new Request\(url, \{ cache: "reload" \}\)/);
  assert.match(serviceWorker, /request\.mode === "navigate"/);
  assert.match(serviceWorker, /caches\.match\(APP_SHELL\)/);

  const manifest = JSON.parse(await readFile(path.join(dist, "manifest.webmanifest"), "utf8"));
  assert.equal(manifest.name, "NEW YORK");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.theme_color, "#050505");
  for (const icon of manifest.icons) {
    assert.ok(relativeFiles.includes(icon.src.replace(/^\//, "")), `${icon.src} must exist.`);
  }

  const headers = await readFile(path.join(dist, "_headers"), "utf8");
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /\/sw\.js\s+Cache-Control: no-cache, no-store, must-revalidate/);
});

test("transportation guidance preserves walking and uses car service for larger jumps", async () => {
  const files = await filesBelow(path.join(dist, "assets"));
  const javascript = (
    await Promise.all(
      files.filter((file) => file.endsWith(".js")).map((file) => readFile(file, "utf8")),
    )
  ).join("\n");
  const css = (
    await Promise.all(
      files.filter((file) => file.endsWith(".css")).map((file) => readFile(file, "utf8")),
    )
  ).join("\n");

  assert.match(javascript, /CAR SERVICE \/ UBER/);
  assert.match(javascript, /MIDTOWN → DUMBO/);
  assert.match(javascript, /NOLITA → CHELSEA/);
  assert.match(javascript, /Solid is walking\. Dashed is a quick car service jump\./);
  assert.match(javascript, /WALKING ROUTE/);
  assert.doesNotMatch(javascript, /\b(?:SUBWAY|TRAIN|TRANSIT)\b/i);
  assert.match(css, /\.map-line\.car\{[^}]*border-top:1px dashed/);
  assert.match(css, /\.map-line\{[^}]*background:var\(--accent\)/);
});
