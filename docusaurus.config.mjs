const [owner, repository] = (process.env.GITHUB_REPOSITORY ?? "ofgarzon2662/tscc-docs").split("/");

export default {
  title: "TSCC User Guide",
  tagline: "Triton Shared Computing Cluster",
  url: `https://${owner}.github.io`,
  baseUrl: `/${repository}/`,
  organizationName: owner,
  projectName: repository,
  trailingSlash: true,
  onBrokenLinks: "throw",
  markdown: {hooks: {onBrokenMarkdownLinks: "throw"}},
  i18n: {defaultLocale: "en", locales: ["en"]},
  presets: [
    ["classic", {
      docs: {
        routeBasePath: "/",
        sidebarPath: "./sidebars.mjs",
        editUrl: `https://github.com/${owner}/${repository}/edit/main/`,
      },
      blog: false,
      theme: {customCss: "./src/css/custom.css"},
    }],
  ],
  themes: [
    ["@easyops-cn/docusaurus-search-local", {
      docsRouteBasePath: "/",
      indexBlog: false,
      indexPages: false,
      // Hash the filename so static servers serve the JSON as an asset.
      hashed: "filename",
      language: ["en"],
      highlightSearchTermsOnTargetPage: true,
    }],
  ],
  themeConfig: {
    colorMode: {defaultMode: "light", disableSwitch: true, respectPrefersColorScheme: false},
    navbar: {
      title: "TSCC",
      items: [
        {type: "doc", docId: "index", label: "User Guide", position: "left"},
        {type: "doc", docId: "condo", label: "TSCC Condo", position: "left"},
        {type: "doc", docId: "hotel", label: "TSCC Hotel", position: "left"},
        {type: "doc", docId: "nist-800-171", label: "TSCC NIST 800-171", position: "left"},
      ],
    },
    footer: {
      links: [
        {
          title: "TSCC resources",
          items: [
            {label: "Official TSCC site", href: "https://www.sdsc.edu/systems/tscc/index.html"},
            {label: "TSCC support", href: "mailto:tscc-support@ucsd.edu"},
            {label: "Source repository", href: `https://github.com/${owner}/${repository}`},
          ],
        },
      ],
    },
  },
};
