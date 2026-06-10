import { expect, test } from "@playwright/test";

function watchConsoleErrors(page: import("@playwright/test").Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test("renders the search-first shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("Search sessions")).toBeVisible();
  await expect(page.getByLabel("Diagnostics")).toBeVisible();
  await expect(page.getByLabel("Search results")).toBeVisible();
});

test("search input accepts known acceptance sample", async ({ page }) => {
  const errors = watchConsoleErrors(page);
  await page.goto("/");
  await page.getByLabel("Search sessions").fill("卖课");
  await expect(page.getByLabel("Search sessions")).toHaveValue("卖课");
  await expect(page.getByLabel("Search results")).toContainText("卖课");
  expect(errors.filter((error) => error.includes("Encountered two children with the same key"))).toEqual([]);
});

test("real fixture searches stay console-clean", async ({ page }) => {
  const errors = watchConsoleErrors(page);
  await page.goto("/");

  for (const term of ["sidebar", "卖课"]) {
    await page.getByLabel("Search sessions").fill(term);
    await expect(page.getByLabel("Search sessions")).toHaveValue(term);
    await expect(page.getByLabel("Search results")).toContainText(term);
    expect(errors.filter((error) => error.includes("Encountered two children with the same key"))).toEqual([]);
  }
});

test("searches do not emit duplicate-key console errors when snippets repeat", async ({ page }) => {
  const errors = watchConsoleErrors(page);
  await page.route("**/api/search**", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        diagnostics: {
          codexHome: "/fixture",
          cachePath: "/fixture/cache/index.json",
          indexedAt: "2026-06-08T00:00:00.000Z",
          counts: {
            dbThreads: 1,
            sessionIndexRecords: 1,
            transcriptFiles: 1,
            archivedTranscriptFiles: 0,
            mergedSessions: 1,
            parseFailures: 0,
          },
          warnings: [],
        },
        results: [
          {
            threadId: "thread-repeat",
            title: "Sidebar duplicate snippet regression",
            cwd: "/Users/jingyang/work/brain",
            status: "active",
            archived: false,
            createdAt: "2026-06-08T00:00:00.000Z",
            updatedAt: "2026-06-08T00:00:00.000Z",
            jsonlPath: "/tmp/repeat.jsonl",
            firstUserMessage: "sidebar search",
            lastUserMessage: "sidebar search",
            assistantPreview: "sidebar search",
            matchedSnippets: ["sidebar search duplicate", "sidebar search duplicate"],
            tags: ["sidebar", "sidebar"],
            sourceNames: ["transcript"],
            score: 10,
          },
        ],
      }),
    });
  });
  await page.goto("/");
  await page.getByLabel("Search sessions").fill("sidebar");
  await expect(page.getByLabel("Search results")).toContainText("Sidebar duplicate snippet regression");
  await expect(page.getByRole("link", { name: /Sidebar duplicate snippet regression/ })).toHaveAttribute("href", "/sessions/thread-repeat");
  expect(errors.filter((error) => error.includes("Encountered two children with the same key"))).toEqual([]);
});

test("opens a dedicated session detail page from a search result", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search sessions").fill("卖课");
  const firstResult = page.getByLabel("Search results").getByRole("link").first();
  await expect(firstResult).toBeVisible();
  await firstResult.click();
  await expect(page).toHaveURL(/\/sessions\//);
  await expect(page.getByRole("link", { name: "Back to search" })).toBeVisible();
  await expect(page.getByLabel("Session detail")).toBeVisible();
});

test("shows restart guidance after restore succeeds", async ({ page }) => {
  await page.route("**/api/sessions/*/restore-sidebar", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        ok: true,
        mode: "restore",
        changed: true,
        backupDir: "/fixture/backup",
        before: { archived: true, updatedAt: 1, updatedAtMs: 1000 },
        after: { archived: false, updatedAt: 2, updatedAtMs: 2000 },
        actions: ["run codex unarchive for the thread"],
        warnings: [],
      }),
    });
  });

  await page.goto("/");
  await page.getByLabel("Search sessions").fill("卖课");
  await page.getByLabel("Search results").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/sessions\//);
  const threadId = decodeURIComponent(new URL(page.url()).pathname.split("/").pop() || "");

  await page.getByRole("button", { name: /Restore to sidebar/ }).click();

  await expect(page.getByText("Restored")).toBeVisible();
  await expect(page.getByText(/Restart Codex App/i)).toBeVisible();
  await expect(page.getByRole("link", { name: "Open in Codex" })).toHaveCount(0);
  expect(threadId).toBeTruthy();
});
