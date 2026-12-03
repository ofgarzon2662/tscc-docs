import {defineConfig, devices} from "@playwright/test";

const repository = (process.env.GITHUB_REPOSITORY ?? "ofgarzon2662/tscc-docs").split("/")[1];
const localhost = `http://127.0.0.1:4173/${repository}/`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [["list"], ["html", {open: "never"}]],
  use: {baseURL: process.env.DOCS_TEST_URL ?? localhost, trace: "retain-on-failure"},
  projects: [
    {name: "desktop", use: {...devices["Desktop Chrome"]}},
    {name: "mobile", use: {...devices["Pixel 7"]}},
  ],
  webServer: process.env.DOCS_TEST_URL ? undefined : {
    command: "npm run serve -- --host 127.0.0.1 --port 4173 --no-open",
    url: localhost,
    timeout: 60_000,
    reuseExistingServer: !process.env.CI,
  },
});
