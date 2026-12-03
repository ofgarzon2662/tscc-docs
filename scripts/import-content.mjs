import {load} from "cheerio";
import {sources} from "./sources.mjs";

export const sourceSections = [
  "system", "system", "access", "storage", "software",
  "allocations", "account", "slurm", "open-ondemand", "citations",
];

const pageDetails = {
  system: ["System and available nodes", "/system"],
  access: ["System access", "/access"],
  storage: ["Storage and data transfer", "/storage"],
  software: ["Software and containers", "/software"],
  allocations: ["Allocations and job charging", "/jobs/allocations"],
  "submit-jobs": ["Submit and monitor jobs", "/jobs/submit"],
  slurm: ["Common Slurm commands", "/jobs/slurm"],
  account: ["Account and usage", "/account"],
  "open-ondemand": ["Open OnDemand", "/open-ondemand"],
  citations: ["Citations and publications", "/citations"],
  condo: ["TSCC Condo", "/condo"],
  hotel: ["TSCC Hotel", "/hotel"],
  "nist-800-171": ["TSCC NIST 800-171 Compliant Environment", "/nist-800-171"],
};

export const imageDescriptions = {
  "TSCC_Hardware-Specs1.png": "Diagram of the TSCC login nodes, Condo and Hotel clusters, network switches, and shared storage. The hardware section describes the topology.",
  "TSCC_Putty1.png": "In PuTTY, select the saved TSCC session, choose Load, and then open the SSH settings category.",
  "TSCC_Putty2.png": "PuTTY SSH settings showing the connection sharing option.",
  "TSCC_Putty3.png": "PuTTY Session screen for saving the updated connection settings.",
  "TSCC_Partition.png": "Sample scontrol show partition output for Hotel, showing its allowed QOS, seven-day time limit, node counts, and billing weights.",
  "TSCC_CLIENT_12.png": "Example output of the TSCC account usage client.",
  "tscc_client_21.png": "Example TSCC client report showing account allocation and usage.",
  "tscc_client_32.png": "Example TSCC client report for a selected reporting period.",
  "tscc_client_4.png": "Example TSCC client account report filtered by part of an account description.",
};

const alias = index => `narrow-wysiwyg-${index + 1}`;
const redirects = new Map([
  [sources.guide, "/"],
  [sources.condo, "/condo/"],
  [sources.hotel, "/hotel/"],
  [sources.nist, "/nist-800-171/"],
  ["http://modules.sourceforge.net/", "https://envmodules.io/"],
  ["https://software.intel.com/en-us/articles/intel-mkl-link-line-advisor",
    "https://www.intel.com/content/www/us/en/developer/tools/oneapi/onemkl-link-line-advisor.html"],
]);
export const guideAnchors = new Map(sourceSections.map((id, index) => [
  alias(index), `${pageDetails[id][1]}/#${alias(index)}`,
]));

const allowed = new Set([
  "a", "abbr", "blockquote", "br", "caption", "code", "col", "colgroup", "dd", "del",
  "details", "div", "dl", "dt", "em", "figcaption", "figure", "h2", "h3", "h4", "h5", "h6",
  "hr", "i", "kbd", "li", "ol", "p", "pre", "s", "samp", "span", "strong", "sub", "summary",
  "sup", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "u", "ul",
]);
const voidTags = new Set(["br", "col", "hr"]);
const structural = new Set(["table", "thead", "tbody", "tfoot", "tr", "colgroup", "ul", "ol", "dl"]);
const drop = new Set([
  "audio", "embed", "iframe", "input", "link", "meta", "noscript", "object", "script", "select",
  "style", "svg", "template", "textarea", "video",
]);
const jsxValue = value => `{${JSON.stringify(value)}}`;
const escapeText = value => value.replace(/[&<>{}]/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", "{": "&#123;", "}": "&#125;",
})[c]);
const textOf = node => node?.type === "text" ? node.data : (node?.children ?? []).map(textOf).join("");
const childrenOf = node => (node.children ?? []).filter(child =>
  !structural.has(node.name) || child.type !== "text" || child.data.trim(),
);
const textWithBreaks = node => node?.name === "br" ? "\n"
  : node?.type === "text" ? node.data : (node?.children ?? []).map(textWithBreaks).join("");

function codeExample(node) {
  if (node.type === "text") return node.data.replace(/[\t\r\n ]+/g, " ");
  if (node.name === "br") return "\n";
  const content = (node.children ?? []).map(codeExample).join("");
  return node.name === "p" || node.name === "div" ? `${content}\n` : content;
}

function descendants(node, tag) {
  return (node.children ?? []).flatMap(child => [
    ...(child.name === tag ? [child] : []),
    ...descendants(child, tag),
  ]);
}

function renderTable(node, state) {
  const caption = (node.children ?? []).find(child => child.name === "caption");
  const label = textOf(caption).trim();
  const rows = (node.children ?? []).flatMap(child =>
    ["thead", "tbody", "tfoot"].includes(child.name) ? (child.children ?? []).filter(row => row.name === "tr")
      : child.name === "tr" ? [child] : [],
  );
  const cells = (rows[0]?.children ?? []).filter(child => ["td", "th"].includes(child.name));
  if (rows.length === 1 && cells.length === 1) {
    const cell = cells[0];
    if (descendants(cell, "table").length) {
      state.layoutTables += 1;
      const inner = cell.children.map(child => renderNode(child, state)).join("");
      const header = label ? `<div className="table-caption">${escapeText(label)}</div>` : "";
      return `<div>${header}${inner}</div>`;
    }
    if (descendants(cell, "code").length && !descendants(cell, "img").length) {
      state.layoutTables += 1;
      state.codeExamples += 1;
      const code = codeExample(cell).replace(/\u00a0/g, " ").split("\n")
        .map(line => line.trimEnd()).join("\n").trim();
      const header = label ? `<figcaption>${escapeText(label)}</figcaption>` : "";
      return `<figure className="code-example">${header}<pre tabIndex={0}><code>${jsxValue(code)}</code></pre></figure>`;
    }
  }

  for (const cell of cells) {
    cell.name = "th";
    cell.attribs = {...cell.attribs, scope: cell.attribs?.scope ?? (Number(cell.attribs?.colspan) > 1 ? "colgroup" : "col")};
  }
  state.tables += 1;
  const body = childrenOf(node).map(child => renderNode(child, state)).join("");
  const name = label || `${state.title} table ${state.tables}`;
  return `<div className="table-scroll" role="region" aria-label=${jsxValue(name)} tabIndex={0}><table${simpleAttributes(node, state)}>${body}</table></div>`;
}

function safeLink(href, from) {
  if (!href?.trim() || href.trim() === "#") return null;
  try {
    const url = new URL(href, from);
    const key = `${url.origin}${url.pathname}`;
    if (url.username || url.password) return null;
    if (url.protocol === "mailto:") {
      return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.pathname)
        && !url.search && url.pathname !== "username@login.tscc.sdsc.edu"
        ? url.href : null;
    }
    if (!["https:", "http:"].includes(url.protocol)) return null;
    if (key === sources.guide && guideAnchors.has(url.hash.slice(1))) {
      return guideAnchors.get(url.hash.slice(1));
    }
    const mapped = redirects.get(url.href) ?? (url.hash ? null : redirects.get(key));
    if (mapped) return mapped;
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function simpleAttributes(node, state) {
  const attr = node.attribs ?? {};
  const kept = [];
  if (/^[A-Za-z][A-Za-z0-9_-]*$/.test(attr.id ?? "") && !state.ids.has(attr.id)) {
    kept.push(` id=${jsxValue(attr.id)}`);
    state.ids.add(attr.id);
  }
  for (const [html, jsx] of [["colspan", "colSpan"], ["rowspan", "rowSpan"], ["start", "start"]]) {
    if (/^[1-9]\d{0,2}$/.test(attr[html] ?? "")) kept.push(` ${jsx}={${Number(attr[html])}}`);
  }
  if (node.name === "th" && ["row", "col", "rowgroup", "colgroup"].includes(attr.scope)) {
    kept.push(` scope=${jsxValue(attr.scope)}`);
  }
  if (node.name === "abbr" && attr.title) kept.push(` title=${jsxValue(attr.title)}`);
  return kept.join("");
}

function renderNode(node, state) {
  if (node.type === "text") return escapeText(node.data.replace(/[\t\r\n ]+/g, " "));
  if (!node.name || drop.has(node.name)) return "";
  if (node.name === "img") {
    const src = node.attribs?.src;
    const url = src ? new URL(src, state.source) : null;
    const name = url?.pathname.split("/").at(-1);
    if (!url || url.origin !== "https://www.sdsc.edu" || !url.pathname.startsWith("/_files/images/")
      || !Object.hasOwn(imageDescriptions, name) || url.search || url.hash) {
      throw new Error(`Image needs review on ${state.source}: ${src}`);
    }
    const variable = state.images.get(name) ?? `tsccImage${state.images.size}`;
    state.images.set(name, variable);
    return `<img src={${variable}} alt=${jsxValue(imageDescriptions[name])} />`;
  }
  if (node.name === "pre") {
    state.codeExamples += 1;
    return `<pre><code>${jsxValue(textWithBreaks(node))}</code></pre>`;
  }
  if (node.name === "code" && !descendants(node, "img").length) {
    return `<code>${jsxValue(textWithBreaks(node))}</code>`;
  }
  if (node.name === "table") return renderTable(node, state);

  const body = childrenOf(node).map(child => renderNode(child, state)).join("");
  if (node.name === "code") return body;
  if (!body.trim() && ["p", "a", "div", "span", "strong", "em", "b"].includes(node.name)
      && !node.attribs?.id) return "";
  if (node.name === "a") {
    const href = safeLink(node.attribs?.href, state.source);
    if (href) {
      state.links.add(href);
      const internal = href.startsWith("/");
      const tag = internal ? "Link" : "a";
      return `<${tag} ${internal ? "to" : "href"}=${jsxValue(href)}${simpleAttributes(node, state)}>${body}</${tag}>`;
    }
    return node.attribs?.id ? `<span${simpleAttributes(node, state)}>${body}</span>` : body;
  }
  const tag = node.name === "b" ? "strong" : node.name;
  if (!allowed.has(tag)) return body;
  const attrs = simpleAttributes(node, state);
  if (voidTags.has(tag)) return `<${tag}${attrs} />`;
  return `<${tag}${attrs}>${body}</${tag}>`;
}

function flattenFlow(nodes) {
  return nodes.flatMap(node => node.name === "div" && !node.attribs?.id
    ? flattenFlow(node.children ?? []) : [node]);
}

function renderPage(id, chunks, source) {
  const [title, slug] = pageDetails[id];
  const state = {title, source, images: new Map(), links: new Set(), ids: new Set(), tables: 0, layoutTables: 0, codeExamples: 0};
  const blocks = [];
  const headings = [];
  for (const {anchor, nodes} of chunks) {
    if (anchor) {
      state.ids.add(anchor);
      blocks.push(`<span id="${anchor}" />`);
    }
    for (const node of flattenFlow(nodes)) {
      const heading = /^h([2-6])$/.exec(node.name ?? "");
      if (heading && !node.attribs?.id) {
        const label = escapeText(textOf(node).replace(/\s+/g, " ").trim());
        const sourceLevel = Number(heading[1]);
        while (headings.length && headings.at(-1) >= sourceLevel) headings.pop();
        if (label && label.toLowerCase() !== title.toLowerCase()) {
          headings.push(sourceLevel);
          blocks.push(`${"#".repeat(headings.length + 1)} ${label}`);
        }
      } else {
        const rendered = renderNode(node, state).trim();
        if (rendered) blocks.push(rendered);
      }
    }
  }
  const imports = [
    ...(Array.from(state.links).some(link => link.startsWith("/")) ? ['import Link from "@docusaurus/Link";'] : []),
    ...Array.from(state.images, ([name, variable]) => `import ${variable} from "@site/static/img/tscc/${name}";`),
  ];
  const header = `---\ntitle: ${JSON.stringify(title)}\nslug: ${slug}\n---`;
  const sourceLink = `[Source on the SDSC website](${source})`;
  return {
    slug,
    mdx: [header, ...imports, ...blocks, sourceLink].join("\n\n") + "\n",
    tables: state.tables,
    layoutTables: state.layoutTables,
    codeExamples: state.codeExamples,
    images: [...state.images.keys()],
    links: [...state.links],
  };
}

function contentNodes($, element) {
  const container = $(element).children(".content-banner").children("div");
  return container.length ? container.contents().toArray() : $(element).contents().toArray();
}

export function convertSources(html) {
  const pages = {};
  const guide = load(html.guide);
  const sections = guide('main .left-rail .wysiwyg-component[id^="narrow-wysiwyg-"]');
  if (sections.length !== sourceSections.length) {
    throw new Error(`Expected ${sourceSections.length} guide sections, found ${sections.length}`);
  }
  const assigned = new Map();
  const add = (id, chunk) => {
    if (!assigned.has(id)) assigned.set(id, []);
    assigned.get(id).push(chunk);
  };
  sourceSections.forEach((id, index) => {
    const anchor = alias(index);
    const element = sections.get(index);
    if (element.attribs.id !== anchor) throw new Error(`Unexpected source section at position ${index + 1}`);
    const nodes = contentNodes(guide, element);
    if (id === "allocations") {
      const flow = flattenFlow(nodes);
      const boundary = flow.findIndex(node => node.name === "h2" && /^running jobs in tscc$/i.test(textOf(node).trim()));
      if (boundary < 1) throw new Error("Could not find the TSCC job submission heading");
      add(id, {anchor, nodes: flow.slice(0, boundary)});
      add("submit-jobs", {nodes: flow.slice(boundary)});
    } else {
      add(id, {anchor, nodes});
    }
  });
  for (const [id, chunks] of assigned) pages[id] = renderPage(id, chunks, sources.guide);

  for (const [key, id] of [["condo", "condo"], ["hotel", "hotel"], ["nist", "nist-800-171"]]) {
    const $ = load(html[key]);
    const selected = $("main .left-rail .wysiwyg-component, main .cards-container .card-content .wysiwyg");
    if (!selected.length) throw new Error(`No content sections on ${sources[key]}`);
    const chunks = selected.map((_, element) => ({
      anchor: element.attribs.id?.match(/^narrow-wysiwyg-\d+$/)?.[0],
      nodes: contentNodes($, element),
    })).get();
    pages[id] = renderPage(id, chunks, sources[key]);
  }
  return pages;
}
