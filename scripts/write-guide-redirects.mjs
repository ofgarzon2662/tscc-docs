import {mkdir, readFile, writeFile} from "node:fs/promises";
import {join} from "node:path";

const project = (process.env.GITHUB_REPOSITORY ?? "ofgarzon2662/tscc-docs").split("/")[1];
const base = `/${encodeURIComponent(project)}/`;
const redirects = JSON.parse(await readFile(".guide-build/redirects.json", "utf8"));
for (const [path, {section, fragments}] of Object.entries(redirects)) {
  const directory = join("build", path.slice(1));
  const fallback = `${base}#${section}`;
  const mapping = JSON.stringify(Object.entries(fragments)).replaceAll("<", "\\u003c");
  const redirect = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="robots" content="noindex"><title>TSCC User Guide</title>
<link rel="canonical" href="${base}">
<script>
  const targets = new Map(${mapping});
  let fragment = location.hash.slice(1);
  try { fragment = decodeURIComponent(fragment); } catch {}
  const target = targets.get(fragment);
  location.replace(target ? ${JSON.stringify(base + "#")} + encodeURIComponent(target) : ${JSON.stringify(fallback)});
</script>
<noscript><meta http-equiv="refresh" content="0;url=${fallback}"></noscript>
</head><body><main><h1>TSCC User Guide</h1><p><a href="${fallback}">Open this section of the TSCC User Guide</a></p></main></body></html>\n`;
  await mkdir(directory, {recursive: true});
  await writeFile(join(directory, "index.html"), redirect, "utf8");
}
