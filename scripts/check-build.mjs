import {access, readFile, readdir} from "node:fs/promises";
import {join} from "node:path";
import {load} from "cheerio";
import {routes} from "./routes.mjs";
import {guideSections} from "../src/guide-sections.mjs";

const canonicalRoutes = ["/", "/search/"];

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
if (!searchIndex.includes("open-ondemand") || !searchIndex.includes("submit-jobs")) {
  throw new Error("The continuous guide sections are missing from the search index.");
}

const sitemap = await readFile("build/sitemap.xml", "utf8");
const project = (process.env.GITHUB_REPOSITORY ?? "ofgarzon2662/tscc-docs").split("/")[1];
for (const route of canonicalRoutes) {
  if (!sitemap.includes(`/${project}${route}</loc>`)) throw new Error(`Missing Pages URL for ${route}`);
}
const pages = new Map(await Promise.all(canonicalRoutes.map(async route => [
  route, load(await readFile(join("build", route, "index.html"), "utf8")),
])));
const sourceManifest = JSON.parse(await readFile("source-manifest.json", "utf8"));
const guide = pages.get("/");
const mainIds = guide("main [id]").toArray().map(el => el.attribs.id);
if (new Set(mainIds).size !== mainIds.length) throw new Error("The continuous guide has duplicate IDs.");
const redirects = JSON.parse(await readFile(".guide-build/redirects.json", "utf8"));
for (const {id, path} of guideSections) {
  const page = sourceManifest.pages[id];
  const section = guide(`[data-guide-section="${id}"]`);
  if (section.length !== 1 || section.find("table").length !== page.tables
    || section.find("pre").length !== page.codeExamples || section.find("img").length !== page.images.length
    || section.find("img").toArray().some(el => !el.attribs.alt?.trim())) {
    throw new Error(`Migrated tables, examples or images do not match the manifest in ${id}`);
  }
  const stub = load(await readFile(join("build", path, "index.html"), "utf8"));
  if (stub("meta[name=robots]").attr("content") !== "noindex"
    || stub("main a[href]").attr("href") !== `/${project}/#${id}`
    || Object.values(redirects[path].fragments).some(fragment => !mainIds.includes(fragment))) {
    throw new Error(`Invalid compatibility link: ${path}`);
  }
}
for (const target of Object.values(sourceManifest.guide_fragments)) {
  const [, id] = target.split("#");
  if (!mainIds.includes(id)) throw new Error(`Missing legacy guide fragment: ${target}`);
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
console.log(`Verified the continuous guide, ${guideSections.length} compatibility redirects, search, fragments and assets.`);
