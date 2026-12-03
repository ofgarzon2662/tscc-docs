# TSCC User Guide

Docusaurus documentation for the Triton Shared Computing Cluster. The site's navigation and local search follow the approach used by [SDSC Expanse Docs](https://github.com/sdsc/expanse-docs). The current pages are an original, source-linked draft. SDSC maintains the linked operational documentation and policies.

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

## Migrate the SDSC source

After confirming SDSC reuse permission for the selected repository, run `npm run import`. It fetches the four public source HTML pages, converts the guide sections to MDX, stages images, and writes a source-to-route manifest with hashes. Each run writes to a new ignored `.migration/snapshot-*` directory. The importer never updates the live docs. Inspect the staged copy, merge reviewed content into `docs/` and approved images into `static/img/tscc/`, and keep the landing page's guide and program links. Retain original SDSC URLs for the policy PDFs, publications, citation DOI, and Open OnDemand portal.

Review source order, legacy fragments, code examples, table captions and headers, image descriptions, and operational instructions with TSCC maintainers. Check the source of any pricing or access guidance before publishing. The build reads from the checkout and indexes that content for search.

## GitHub Pages

Once SDSC clears republication and the full migration passes review, set the Pages source to **GitHub Actions** and set the repository variable `PAGES_RELEASE_READY` to `true`. The workflow builds and tests every pull request. Only verified default branch builds upload a Pages artifact and deploy. Configure `Verify docs` as a required status check on `main` and use the `github-pages` deployment environment. Owners can run the checks manually from the Actions tab.

The separate maintenance workflow checks maintained external links and dependency advisories weekly. See [Security review](SECURITY-REVIEW.md) for the version baseline and publication checks.
