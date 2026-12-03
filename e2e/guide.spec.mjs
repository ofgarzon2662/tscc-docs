import {test, expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {routes} from "../scripts/routes.mjs";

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

for (const route of routes) {
  test(`accessible documentation at ${route}`, async ({page}, testInfo) => {
    const response = await page.goto(route.slice(1) || ".");
    expect(response?.ok()).toBeTruthy();
    await expect(page.getByRole("main").getByRole("heading", {level: 1})).toBeVisible();
    await expectAccessible(page, testInfo);
  });
}

test("guide links are reachable with a keyboard", async ({page, isMobile}, testInfo) => {
  await page.goto(".");
  const skip = page.getByRole("link", {name: /skip to main content/i});
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.getByRole("main")).toBeVisible();

  if (isMobile) {
    await page.getByRole("button", {name: /toggle navigation bar/i}).press("Enter");
    await expectAccessible(page, testInfo);
    await page.getByRole("button", {name: /back to main menu/i}).press("Enter");
  }
  const navigation = page.locator(isMobile ? ".navbar-sidebar__items > .menu:first-child" : ".navbar");
  await navigation.getByRole("link", {name: "TSCC Hotel", exact: true}).press("Enter");
  await expect(page).toHaveURL(/\/hotel\/$/);
  await expect(page.getByRole("heading", {name: "TSCC Hotel", level: 1})).toBeVisible();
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
  const result = main.locator('a[href*="/open-ondemand/"]').first();
  await expect(result).toBeVisible();
  await expectAccessible(page, testInfo);
  await result.press("Enter");
  await expect(page).toHaveURL(/\/open-ondemand\/($|[?#])/);
  await expect(page.getByRole("main").getByRole("heading", {name: "Open OnDemand", level: 1})).toBeVisible();
});

test("narrow view stays readable and a section link opens directly", async ({page}, testInfo) => {
  await page.setViewportSize({width: 320, height: 720});
  await page.goto("storage/#choose-a-storage-location");
  await expect(page.locator("#choose-a-storage-location")).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
  await expectAccessible(page, testInfo);
});
