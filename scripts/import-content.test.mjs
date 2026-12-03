import assert from "node:assert/strict";
import {test} from "node:test";
import {convertSources} from "./import-content.mjs";

function sourceFixture(firstSection = "<p>Sample overview</p>") {
  const sections = Array.from({length: 10}, (_, i) => {
    const sample = i === 0 ? firstSection : "<p>Sample section</p>";
    const jobs = i === 5 ? "<h2>Running Jobs in TSCC</h2><pre>first\nsecond</pre>" : "";
    return `<div class="wysiwyg-component" id="narrow-wysiwyg-${i + 1}"><h2>Topic ${i + 1}</h2>${sample}${jobs}</div>`;
  });
  const companion = '<main><div class="left-rail"><div class="wysiwyg-component"><p>Companion content</p></div></div></main>';
  return {
    guide: `<main><div class="left-rail">${sections.join("")}</div></main>`,
    condo: companion, hotel: companion, nist: companion,
  };
}

test("maps guide sections and keeps Slurm submission separate from allocations", () => {
  const result = convertSources(sourceFixture());
  assert.equal(Object.keys(result).length, 13);
  assert.match(result.system.mdx, /id="narrow-wysiwyg-1"/);
  assert.match(result.system.mdx, /id="narrow-wysiwyg-2"/);
  assert.match(result["submit-jobs"].mdx, /first\\nsecond/);
  assert.doesNotMatch(result.allocations.mdx, /first\\nsecond/);
});

test("keeps safe links and text while removing active HTML and MDX syntax", () => {
  const markup = `<script>Untrusted script contents</script>
    <p onclick="placeholder()">Visible {source} text</p>
    <iframe src="https://example.org"></iframe>
    <a href="data:text/plain,placeholder">Untrusted link label</a>
    <a href="#narrow-wysiwyg-3">Access</a>
    <a href="mailto:tscc-support@ucsd.edu">Support</a>`;
  const {mdx} = convertSources(sourceFixture(markup)).system;
  assert.doesNotMatch(mdx, /script contents|onclick|iframe|data:text/);
  assert.match(mdx, /Visible &#123;source&#125; text/);
  assert.match(mdx, /Untrusted link label/);
  assert.match(mdx, /to=\{"\/access\/#narrow-wysiwyg-3"\}/);
  assert.match(mdx, /mailto:tscc-support@ucsd.edu/);
});

test("stops the import when a source image or section needs review", () => {
  assert.throws(
    () => convertSources(sourceFixture('<img src="https://example.org/unknown.png">')),
    /Image needs review/,
  );
  const sources = sourceFixture();
  sources.guide = sources.guide.replace('id="narrow-wysiwyg-3"', "");
  assert.throws(() => convertSources(sources), /Expected 10 guide sections/);
});

test("keeps images inside source code tags and gives tables and code usable markup", () => {
  const fixture = sourceFixture(`<p><code><img src="/_files/images/tscc_client_21.png"></code></p>
    <table><caption>Rates</caption><tbody>
      <tr><td>Service</td><td>Rate</td></tr><tr><td>CPU</td><td>Example</td></tr>
    </tbody></table>
    <table><caption>Shell example</caption><tr><td><p><code>first</code></p><p><code>second</code></p></td></tr></table>`);
  const page = convertSources(fixture).system;
  assert.deepEqual(page.images, ["tscc_client_21.png"]);
  assert.equal(page.tables, 1);
  assert.equal(page.layoutTables, 1);
  assert.equal(page.codeExamples, 1);
  assert.match(page.mdx, /<th scope=\{"col"\}>Service<\/th>/);
  assert.match(page.mdx, /<figcaption>Shell example<\/figcaption><pre tabIndex=\{0\}><code>\{"first\\nsecond"\}/);
});
