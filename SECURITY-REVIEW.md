# Security review

Baseline checked December 3, 2026. The site produces static public pages. The TSCC portal login stays on SDSC's portal.

| Component | Reviewed version |
| --- | --- |
| Node.js LTS | 22.23.5 |
| Docusaurus and classic preset | 3.10.2 |
| Docusaurus local search | 0.55.3 |
| React and React DOM | 19.3.1 |
| Cheerio | 1.2.0 |
| Playwright and axe integration | 1.65.2 and 4.14.1 |

The initial lockfile produced 23 npm audit findings, including transitive findings reported against Docusaurus. Pinned overrides resolve the flagged versions while keeping the Expanse framework version. The refreshed full and production npm audits each reported zero known vulnerabilities. This result applies to the checked lockfile and the advisories known on the review date.

| Override | Purpose |
| --- | --- |
| `serialize-javascript@7.1.3` | Patched webpack build dependency |
| `tinypool@2.1.2` | Patched Docusaurus worker dependency |
| `websocket-driver@0.8.2` under SockJS | Patched preview-server dependency |
| `uuid@11.1.1` under SockJS | Patched preview-server dependency |

Review these overrides on Docusaurus upgrades and remove each when the dependency graph selects a patched version on its own.

## Controls

- The importer uses a fixed set of public SDSC HTML URLs, disallows redirects, limits response sizes, and uses a list of approved image paths and PNG signature validation. It keeps a small set of HTML elements and attributes and preserves only allowed link schemes. Scraping and deployment are separate operations.
- Workflows use commit-pinned actions, read-only permissions for build and test jobs, and checkout without persistent credentials. The deployment job receives Pages and OIDC permissions after verification on `main`. The workflow installs from the lockfile with dependency lifecycle scripts disabled.
- Dependabot monitors npm and GitHub Actions. CI fails on high or critical dependencies flagged by npm audit. The scheduled audit additionally surfaces moderate findings. Review lockfile changes, newly declared actions, and any imported content before release.

See [GitHub Actions secure use guidance](https://docs.github.com/en/actions/reference/security/secure-use) and the [Node.js releases policy](https://nodejs.org/en/about/previous-releases).
