import {access, readFile, readdir} from "node:fs/promises";
import {join} from "node:path";
import {load} from "cheerio";
import {routes} from "./routes.mjs";

const builtRoutes = new Set();
async function findRoutes(directory, prefix = "/") {
  for (const entry of await readdir(directory, {withFileTypes: true})) {
    if (entry.isDirectory()) {
      await findRoutes(join(directory, entry.name), `${prefix}${entry.name}/`);
    } else if (entry.name === "index.html") {
      builtRoutes.add(prefix);
    }
  }
}

await findRoutes("build");
for (const route of routes) {
  if (!builtRoutes.delete(route)) throw new Error(`Missing documentation route: ${route}`);
}
if (builtRoutes.size) throw new Error(`Add new public routes to the test inventory: ${[...builtRoutes].join(", ")}`);

const searchIndexes = (await readdir("build")).filter(name => /^search-index-[a-f0-9]+\.json$/.test(name));
if (searchIndexes.length !== 1) throw new Error("Expected one filename-hashed local search index.");
const searchIndex = await readFile(join("build", searchIndexes[0]), "utf8");
if (!searchIndex.includes("/open-ondemand/")) throw new Error("The public guide is missing from the search index.");

const sitemap = await readFile("build/sitemap.xml", "utf8");
const project = (process.env.GITHUB_REPOSITORY ?? "ofgarzon2662/tscc-docs").split("/")[1];
for (const route of routes) {
  if (!sitemap.includes(`/${project}${route}</loc>`)) throw new Error(`Missing Pages URL for ${route}`);
}
const pages = new Map(await Promise.all(routes.map(async route => [
  route, load(await readFile(join("build", route, "index.html"), "utf8")),
])));
const sourceManifest = JSON.parse(await readFile("source-manifest.json", "utf8"));
for (const page of Object.values(sourceManifest.pages)) {
  const $ = pages.get(`${page.slug}/`);
  if (!$) throw new Error(`Missing migrated page: ${page.slug}`);
  if ($("main table").length !== page.tables || $("main pre").length !== page.codeExamples
    || $("main img").length !== page.images.length || $("main img").toArray().some(el => !el.attribs.alt?.trim())) {
    throw new Error(`Migrated tables, examples or images do not match the manifest at ${page.slug}`);
  }
}
for (const target of Object.values(sourceManifest.guide_fragments)) {
  const [route, id] = target.split("#");
  if (!pages.get(route)?.(`[id="${id}"]`).length) throw new Error(`Missing legacy guide fragment: ${target}`);
}

const base = `/${project}/`;
const origin = "https://docs.invalid";
const checkedFiles = new Set();
for (const [route, $] of pages) {
  for (const tag of $("a[href], img[src], script[src]").toArray()) {
    const ref = tag.attribs.href ?? tag.attribs.src;
    const target = new URL(ref, `${origin}${base}${route.slice(1)}`);
    if (tag.name === "script" && target.origin !== origin) {
      throw new Error(`Unexpected external script from ${route}: ${ref}`);
    }
    if (target.origin !== origin || !target.pathname.startsWith(base)) continue;
    const relative = `/${target.pathname.slice(base.length)}`;
    const targetPage = pages.get(relative);
    if (targetPage) {
      if (target.hash && !targetPage("[id]").toArray().some(el => el.attribs.id === decodeURIComponent(target.hash.slice(1)))) {
        throw new Error(`Unresolved local fragment from ${route}: ${ref}`);
      }
    } else if (relative !== "/404.html" && !checkedFiles.has(relative)) {
      checkedFiles.add(relative);
      try {
        await access(join("build", relative));
      } catch {
        throw new Error(`Unresolved local link or asset from ${route}: ${ref}`);
      }
    }
  }
}
console.log(`Verified ${routes.length} public routes, their Pages URLs, local links, fragments and assets.`);
