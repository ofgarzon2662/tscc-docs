import {createHash} from "node:crypto";
import {mkdir, mkdtemp, writeFile} from "node:fs/promises";
import {join} from "node:path";
import {convertSources, guideAnchors} from "./import-content.mjs";
import {sources} from "./sources.mjs";

async function readPublicFile(url, contentType, maxBytes) {
  const response = await fetch(url, {redirect: "error", signal: AbortSignal.timeout(20_000)});
  if (!response.ok || !response.headers.get("content-type")?.startsWith(contentType)) {
    await response.body?.cancel();
    throw new Error(`Unexpected response for ${url} (${response.status})`);
  }
  const reader = response.body.getReader();
  const parts = [];
  let bytes = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.length;
      if (bytes > maxBytes) throw new Error(`Source exceeds the allowed size: ${url}`);
      parts.push(part.value);
    }
  } finally {
    await reader.cancel();
  }
  return Buffer.concat(parts);
}

const snapshots = {};
const html = {};
for (const [key, url] of Object.entries(sources)) {
  const body = await readPublicFile(url, "text/html", 3_000_000);
  snapshots[key] = {url, sha256: createHash("sha256").update(body).digest("hex")};
  html[key] = body.toString("utf8");
}
const pages = convertSources(html);

const assets = new Map();
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
for (const name of new Set(Object.values(pages).flatMap(page => page.images))) {
  const url = `https://www.sdsc.edu/_files/images/${encodeURIComponent(name)}`;
  const bytes = await readPublicFile(url, "image/png", 8_000_000);
  if (!bytes.subarray(0, 8).equals(pngSignature)) throw new Error(`Invalid PNG: ${name}`);
  assets.set(name, bytes);
}

await mkdir(".migration", {recursive: true});
const stage = await mkdtemp(join(".migration", "snapshot-"));
const docs = join(stage, "docs");
const images = join(stage, "static", "img", "tscc");
await mkdir(docs, {recursive: true});
await mkdir(images, {recursive: true});
for (const [name, page] of Object.entries(pages)) {
  await writeFile(join(docs, `${name}.mdx`), page.mdx, {flag: "wx"});
}
for (const [name, bytes] of assets) {
  await writeFile(join(images, name), bytes, {flag: "wx"});
}
const manifest = {
  retrieved_at: new Date().toISOString(),
  sources: snapshots,
  guide_fragments: Object.fromEntries(guideAnchors),
  pages: Object.fromEntries(Object.entries(pages).map(([id, {mdx: _content, ...detail}]) => [id, detail])),
  images: Object.fromEntries([...assets].map(([name, bytes]) => [
    name, {sha256: createHash("sha256").update(bytes).digest("hex")},
  ])),
};
await writeFile(join(stage, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", {flag: "wx"});
console.log(`Staged ${Object.keys(pages).length} pages and ${assets.size} images in ${stage}. Review the manifest and content before merging.`);
