# TSCC User Guide

Docusaurus documentation for the Triton Shared Computing Cluster. The SDSC user guide, TSCC Condo, TSCC Hotel, and the NIST 800-171 environment appear on one continuous page with local search and optional dark mode. The [source manifest](source-manifest.json) records source URLs, original anchors, and asset hashes.

## Run and test locally

Use the Node release pinned in `.nvmrc`. The build uses the GitHub Pages project path `/tscc-docs/`.

```sh
npm ci --ignore-scripts
npm test
npm run build
npx --no-install playwright install chromium
npm run test:e2e
npm audit --audit-level=high
npm audit --omit=dev --audit-level=high
```

Use `npm start` for editing or `npm run serve` to serve a production build. Both can be opened at `http://localhost:3000/tscc-docs/` with their default port.

The start and build commands assemble the guide from the introduction and source sections in `docs/`. Edit those source files and restart the dev server to regenerate the page. Production builds also create bookmark redirects from the previous topic paths to the matching section or subsection.

## Migrate the SDSC source

Run `npm run import` to refresh the source snapshot. It fetches the four public HTML pages, converts the guide sections to MDX, stages images, and writes a source-to-route manifest with hashes. Each run writes to a new ignored `.migration/snapshot-*` directory. Inspect the staged copy, merge reviewed content into `docs/` and approved images into `static/img/tscc/`, and keep the landing page's guide and program links. Retain original SDSC URLs for the policy PDFs, publications, citation DOI, and Open OnDemand portal.

Review source order, legacy fragments, code examples, table captions and headers, image descriptions, and operational instructions with TSCC maintainers. Check the source of any pricing or access guidance before publishing. The build reads from the checkout and indexes that content for search.

The masthead pairs the [official SDSC wordmark](https://www.sdsc.edu/_files/images/SDSC-logo.svg) with the [official UC San Diego Halıcıoğlu School logo](https://www.sdsc.edu/_files/images/ucsdlogo-hsdsc-bluegold.svg), as shown on the SDSC website. The files are stored unmodified in `static/img/brand/`. [SDSC Brand Guide](https://www.sdsc.edu/about/brand.html) · [UC San Diego Web and Digital](https://brand.ucsd.edu/using-the-brand/web-and-digital/index.html)

## GitHub Pages

The [published guide](https://ofgarzon2662.github.io/tscc-docs/) uses GitHub Actions. Every pull request builds and tests the site. Only verified `main` builds upload a Pages artifact and deploy, and the `PAGES_RELEASE_READY` repository variable controls publishing. The `Verify docs` check is required on `main`. Owners can also run the workflow from the Actions tab.

The separate maintenance workflow checks maintained external links and dependency advisories weekly. See [Security review](SECURITY-REVIEW.md) for the version baseline and publication checks.
