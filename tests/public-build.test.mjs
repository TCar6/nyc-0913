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
