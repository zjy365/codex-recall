import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  webServer: {
    command: "CODEX_HOME=tests/fixtures/codex-home npm run dev",
    url: "http://127.0.0.1:32117",
    reuseExistingServer: true,
  },
  use: {
    baseURL: "http://127.0.0.1:32117",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
