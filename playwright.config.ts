import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  webServer: {
    command: "CODEX_HOME=tests/fixtures/codex-home CODEX_RECALL_CACHE_DIR=.tmp-tests/e2e-cache CODEX_RECALL_PORT=32118 next dev -H 127.0.0.1 -p 32118",
    url: "http://127.0.0.1:32118",
    reuseExistingServer: false,
  },
  use: {
    baseURL: "http://127.0.0.1:32118",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
