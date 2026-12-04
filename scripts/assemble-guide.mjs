import {mkdir, readFile, writeFile} from "node:fs/promises";
import {createSlugger} from "@docusaurus/utils";
import {load} from "cheerio";
import {guideSections} from "../src/guide-sections.mjs";

const format = text => text.replace(/\r\n/g, "\n");
const intro = format(await readFile("docs/index.mdx", "utf8"));
const introduction = /^---\n([\s\S]+?)\n---\n([\s\S]*)$/.exec(intro);
if (!introduction) throw new Error("The guide introduction needs Docusaurus front matter.");

const imports = ['import GuideContents from "@site/src/components/GuideContents";'];
const manifest = JSON.parse(await readFile("source-manifest.json", "utf8"));
const anchors = new Set(Object.values(manifest.guide_fragments));
const sections = [];
const redirects = {};
for (const {id, title, path} of guideSections) {
  const raw = format(await readFile(`docs/${id}.mdx`, "utf8"));
  const source = raw.replace(/^---\n[\s\S]*?\n---\n/, "");
  if (source === raw) throw new Error(`Missing source front matter for ${id}`);
  const aliases = new Map();
  let hardwareDiagramAlias;
  const slugger = createSlugger();
  const fragments = {};
  const namespace = `guide-${id}-`;

  for (const declaration of source.match(/^import .*;\s*$/gm) ?? []) {
    const asset = /^import (tsccImage\d+) from "@site\/(static\/img\/tscc\/[A-Za-z0-9_-]+\.png)";/.exec(declaration.trim());
    if (asset) {
      if (asset[2] === "static/img/tscc/TSCC_Hardware-Specs1.png") {
        hardwareDiagramAlias = asset[1];
        imports.push('import HardwareDiagram from "@site/src/components/HardwareDiagram";');
        continue;
      }
      const name = `asset${imports.length}`;
      const png = await readFile(asset[2]);
      const width = png.readUInt32BE(16);
      const height = png.readUInt32BE(20);
      aliases.set(asset[1], {name, width, height});
      imports.push(`import ${name} from "@site/${asset[2]}";`);
    } else if (declaration.trim() !== 'import Link from "@docusaurus/Link";') {
      throw new Error(`Unexpected import in ${id}`);
    }
  }
  const content = source.replace(/^import .*;\s*$/gm, "")
    .replace(/<img src=\{(tsccImage\d+)\}[^>]*\/>/g, (markup, alias) =>
      alias === hardwareDiagramAlias ? "<HardwareDiagram />" : markup,
    )
    .replace(/src=\{(tsccImage\d+)\}/g, (_, alias) => {
    const asset = aliases.get(alias);
    if (!asset) throw new Error(`Image import is missing in ${id}: ${alias}`);
    return `src={${asset.name}} width={${asset.width}} height={${asset.height}} loading="lazy" decoding="async"`;
  }).replace(/\bid=(?:"([A-Za-z0-9_-]+)"|\{"([A-Za-z0-9_-]+)"\})/g, (_, literal, expression) => {
    const old = literal ?? expression;
    const next = anchors.has(`${path}#${old}`) ? old : namespace + old;
    fragments[old] = next;
    return `id="${next}"`;
  }).replace(/^(#{2,6})\s+(.+)$/gm, (_, depth, label) => {
    const plain = load(label, {xml: false}, false).text().replace(/[*`]/g, "");
    const old = slugger.slug(plain);
    if (!old) throw new Error(`Cannot generate a heading link in ${id}`);
    const next = namespace + old;
    fragments[old] = next;
    return `${"#".repeat(Math.min(depth.length + 1, 6))} ${label} {/* #${next} */}`;
  }).replace(/<Link to=\{("(?:[^"\\]|\\.)*")\}>/g, (_, token) => {
    const [url, fragment] = JSON.parse(token).split("#");
    const section = guideSections.find(candidate => candidate.path === url);
    const target = fragment ? fragment : section?.id ?? (url === "/" ? "guide-title" : null);
    if (!target) throw new Error(`Unmapped guide link in ${id}: ${token}`);
    return `<a href={${JSON.stringify("#" + target)}}>`;
  }).replaceAll("</Link>", "</a>").trim();

  redirects[path] = {section: id, fragments};
  sections.push(`<section className="guide-section" data-guide-section="${id}" aria-labelledby="${id}">\n\n## ${title} {/* #${id} */}\n\n${content}\n\n</section>`);
}

const assembled = [
  `---\n${introduction[1]}\n---`,
  imports.join("\n"),
  introduction[2].trim(),
  '<div className="guide-layout">',
  "<GuideContents />",
  '<div className="guide-reading">',
  ...sections,
  "</div>",
  "</div>",
].join("\n\n") + "\n";

await mkdir(".guide-build", {recursive: true});
await writeFile(".guide-build/index.mdx", assembled, "utf8");
await writeFile(".guide-build/redirects.json", JSON.stringify(redirects, null, 2), "utf8");
console.log(`Assembled one continuous guide with ${guideSections.length} sections.`);
