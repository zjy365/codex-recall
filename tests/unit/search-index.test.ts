import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildIndex, searchSessions } from "@/lib/server/search-index";

const fixtureHome = path.join(process.cwd(), "tests/fixtures/codex-home");

describe("search index", () => {
  it("builds an index and finds sessions by content", async () => {
    const cacheDir = path.join(process.cwd(), ".tmp-tests/codex-recall");
    await fs.rm(cacheDir, { recursive: true, force: true });
    const payload = await buildIndex(
      {
        codexHome: fixtureHome,
        stateDb: path.join(fixtureHome, "state_5.sqlite"),
        sessionIndex: path.join(fixtureHome, "session_index.jsonl"),
        sessionsDir: path.join(fixtureHome, "sessions"),
        archivedSessionsDir: path.join(fixtureHome, "archived_sessions"),
        globalState: path.join(fixtureHome, ".codex-global-state.json"),
        cacheDir,
        cacheFile: path.join(cacheDir, "index.json"),
      },
      {
        threadRows: JSON.parse(await fs.readFile(path.join(fixtureHome, "state_5.fixture.json"), "utf8")),
      },
    );
    const results = searchSessions(payload, { query: "卖课", cwd: "", timeBucket: "all", archived: "all" });
    expect(results[0].threadId).toBe("thread-111");
    expect(results[0].matchedSnippets[0]).toContain("卖课");
  });

  it("limits returned search results", async () => {
    const cacheDir = path.join(process.cwd(), ".tmp-tests/codex-recall-limit");
    await fs.rm(cacheDir, { recursive: true, force: true });
    const payload = await buildIndex(
      {
        codexHome: fixtureHome,
        stateDb: path.join(fixtureHome, "state_5.sqlite"),
        sessionIndex: path.join(fixtureHome, "session_index.jsonl"),
        sessionsDir: path.join(fixtureHome, "sessions"),
        archivedSessionsDir: path.join(fixtureHome, "archived_sessions"),
        globalState: path.join(fixtureHome, ".codex-global-state.json"),
        cacheDir,
        cacheFile: path.join(cacheDir, "index.json"),
      },
      {
        threadRows: JSON.parse(await fs.readFile(path.join(fixtureHome, "state_5.fixture.json"), "utf8")),
      },
    );
    const results = searchSessions(payload, { query: "", cwd: "", timeBucket: "all", archived: "all" }, { limit: 1 });
    expect(results).toHaveLength(1);
  });
});
