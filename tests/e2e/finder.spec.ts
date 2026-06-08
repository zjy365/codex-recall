import { expect, test } from "@playwright/test";

test("renders the search-first shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("Search sessions")).toBeVisible();
  await expect(page.getByLabel("Diagnostics")).toBeVisible();
  await expect(page.getByLabel("Search results")).toBeVisible();
  await expect(page.getByLabel("Session detail")).toBeVisible();
});

test("search input accepts known acceptance sample", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search sessions").fill("卖课");
  await expect(page.getByLabel("Search sessions")).toHaveValue("卖课");
  await expect(page.getByLabel("Search results")).toContainText("卖课");
});
