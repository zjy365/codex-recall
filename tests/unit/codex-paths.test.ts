import { describe, expect, it } from "vitest";
import { resolveCodexPaths } from "@/lib/server/codex-paths";

describe("resolveCodexPaths", () => {
  it("uses CODEX_HOME when provided", () => {
    const paths = resolveCodexPaths({ CODEX_HOME: "/tmp/codex-home", HOME: "/Users/example" });
    expect(paths.codexHome).toBe("/tmp/codex-home");
    expect(paths.stateDb).toBe("/tmp/codex-home/state_5.sqlite");
    expect(paths.sessionIndex).toBe("/tmp/codex-home/session_index.jsonl");
    expect(paths.sessionsDir).toBe("/tmp/codex-home/sessions");
    expect(paths.archivedSessionsDir).toBe("/tmp/codex-home/archived_sessions");
  });

  it("falls back to HOME/.codex", () => {
    const paths = resolveCodexPaths({ HOME: "/Users/example" });
    expect(paths.codexHome).toBe("/Users/example/.codex");
  });

  it("allows overriding the cache directory", () => {
    const paths = resolveCodexPaths({ HOME: "/Users/example", CODEX_RECALL_CACHE_DIR: "/tmp/codex-recall-cache" });
    expect(paths.cacheDir).toBe("/tmp/codex-recall-cache");
    expect(paths.cacheFile).toBe("/tmp/codex-recall-cache/index.json");
  });

  it("keeps the old cache override for compatibility", () => {
    const paths = resolveCodexPaths({ HOME: "/Users/example", CODEX_SESSION_FINDER_CACHE_DIR: "/tmp/session-finder-cache" });
    expect(paths.cacheDir).toBe("/tmp/session-finder-cache");
  });
});
