import {test, expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {guideSections} from "../src/guide-sections.mjs";

async function expectAccessible(page, testInfo) {
  const result = await new AxeBuilder({page})
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  await testInfo.attach("axe-results", {
    body: JSON.stringify({violations: result.violations, incomplete: result.incomplete}, null, 2),
    contentType: "application/json",
  });
  expect(result.violations.map(v => ({id: v.id, targets: v.nodes.map(n => n.target)}))).toEqual([]);
}

for (const route of ["/", "/search/"]) {
  test(`accessible documentation at ${route}`, async ({page}, testInfo) => {
    const renderErrors = [];
    page.on("pageerror", error => renderErrors.push(error.message));
    const response = await page.goto(route.slice(1) || ".");
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole("main").getByRole("heading", {level: 1})).toBeVisible();
    await expectAccessible(page, testInfo);
    expect(renderErrors).toEqual([]);
  });
}

for (const {path, id} of guideSections) {
  test(`previous address ${path} opens the matching guide section`, async ({page}) => {
    await page.goto(path.slice(1));
    await expect(page).toHaveURL(new RegExp(`/#${id}$`));
    await expect(page.locator(`#${id}`)).toBeVisible();
  });
}

test("guide links are reachable with a keyboard", async ({page, isMobile}, testInfo) => {
  await page.goto(".");
  const skip = page.getByRole("link", {name: /skip to main content/i});
  await page.keyboard.press("Tab");
  if (await page.evaluate(() => document.activeElement === document.body)) {
    await page.keyboard.press("Tab");
  }
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.getByRole("main")).toBeVisible();

  if (isMobile) await page.locator(".guide-contents-mobile summary").press("Enter");
  const navigation = page.getByRole("navigation", {name: "Guide contents"});
  await expect(navigation).toBeVisible();
  if (isMobile) await expectAccessible(page, testInfo);
  await page.evaluate(() => { window.originalGuideDocument = true; });
  await navigation.getByRole("link", {name: "TSCC Hotel", exact: true}).press("Enter");
  await expect(page).toHaveURL(/\/#hotel$/);
  await expect(page.locator("h2#hotel")).toHaveText(/TSCC Hotel/);
  expect(await page.evaluate(() => window.originalGuideDocument)).toBe(true);
  await page.goBack();
  await expect(page.getByRole("heading", {name: "TSCC User Guide", level: 1})).toBeVisible();
});

test("local search opens results and navigates to the matching document", async ({page}, testInfo) => {
  await page.goto(".");
  const search = page.getByRole("searchbox", {name: "Search documentation"});
  await search.fill("Open OnDemand");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/search\/\?q=Open\+OnDemand/);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", {name: /search results for/i})).toBeVisible();
  const result = main.locator('a[href*="#open-ondemand"]').first();
  await expect(result).toBeVisible();
  await expectAccessible(page, testInfo);
  await result.press("Enter");
  await expect(page).toHaveURL(/#open-ondemand/);
  await expect(page.locator("h2#open-ondemand")).toHaveText(/Open OnDemand/);
});

test("narrow view stays readable and a section link opens directly", async ({page}, testInfo) => {
  await page.setViewportSize({width: 320, height: 720});
  await page.goto("storage/#narrow-wysiwyg-4");
  await expect(page).toHaveURL(/\/#narrow-wysiwyg-4$/);
  await expect(page.locator("#narrow-wysiwyg-4")).toBeAttached();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
  await expectAccessible(page, testInfo);
});

test("migrated images, official marks, and formatted Slurm scripts render", async ({page}) => {
  await page.setViewportSize({width: 320, height: 720});
  await page.goto("./#submit-jobs");
  const assets = page.locator("header.tscc-masthead img, main img");
  await expect(assets).toHaveCount(11);
  await expect(page.locator('main img[loading="lazy"][width][height]')).toHaveCount(9);
  const diagram = page.getByRole("link", {name: "View full-size diagram of the TSCC hardware"});
  await expect(diagram).toHaveAttribute("href", /\/img\/tscc\/tscc-hardware-topology\.svg$/);
  await expect(diagram.getByRole("img")).toHaveAttribute("src", /\/img\/tscc\/tscc-hardware-topology\.svg$/);
  for (const image of await assets.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(el =>
      el.complete && el.naturalWidth > 0 && !!el.alt.trim(),
    )).toBe(true);
  }
  await expect(page.locator("main [data-guide-section]")).toHaveCount(13);
  const example = page.locator('[data-guide-section="submit-jobs"] .code-example pre').filter({hasText: "#SBATCH --partition=hotel"}).first();
  await expect(example).toBeVisible();
  expect((await example.textContent()).split("\n").length).toBeGreaterThan(5);
  await expect(page.locator("main table th[scope]").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("light and dark mode work with the keyboard and persist across navigation", async ({page}, testInfo) => {
  await page.goto(".");
  const toggle = page.getByRole("button", {name: /switch between dark and light mode/i}).first();
  await expect(toggle).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await toggle.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expectAccessible(page, testInfo);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("./search/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expectAccessible(page, testInfo);
  await toggle.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("an older subsection bookmark opens the equivalent heading", async ({page}) => {
  await page.goto("system/#technical-summary");
  await expect(page).toHaveURL(/\/#guide-system-technical-summary$/);
  await expect(page.locator("#guide-system-technical-summary")).toHaveText(/Technical Summary/);
});
