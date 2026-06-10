import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { CodexPaths } from "@/lib/server/codex-paths";
import { restoreSidebarVisibility } from "@/lib/server/restore-sidebar";
import { sqliteExec, sqliteJsonQuery } from "@/lib/server/sqlite";

async function fixturePaths(name: string): Promise<CodexPaths> {
  const root = path.join(process.cwd(), ".tmp-tests", name);
  const codexHome = path.join(root, ".codex");
  const cacheDir = path.join(root, "cache");
  await fs.rm(root, { recursive: true, force: true });
  await fs.mkdir(codexHome, { recursive: true });
  return {
    codexHome,
    stateDb: path.join(codexHome, "state_5.sqlite"),
    sessionIndex: path.join(codexHome, "session_index.jsonl"),
    sessionsDir: path.join(codexHome, "sessions"),
    archivedSessionsDir: path.join(codexHome, "archived_sessions"),
    globalState: path.join(root, ".codex-global-state.json"),
    cacheDir,
    cacheFile: path.join(cacheDir, "index.json"),
  };
}

async function seedThread(paths: CodexPaths) {
  const archivedTranscript = path.join(paths.archivedSessionsDir, "rollout-2026-06-08T02-00-00-thread-222.jsonl");
  await fs.mkdir(path.dirname(archivedTranscript), { recursive: true });
  await fs.writeFile(archivedTranscript, `${JSON.stringify({ type: "session_meta", payload: { id: "thread-222", cwd: "/fixture" } })}\n`);
  await sqliteExec(
    paths.stateDb,
    `
      create table threads (
        id text primary key,
        title text not null,
        cwd text not null,
        rollout_path text not null,
        archived integer not null default 0,
        archived_at integer,
        updated_at integer,
        updated_at_ms integer
      );
      insert into threads (id, title, cwd, rollout_path, archived, archived_at, updated_at, updated_at_ms)
      values ('thread-222', 'Codex sidebar session visibility', '/fixture', '${archivedTranscript}', 1, 1780104500, 1780104400, 1780104400000);
    `,
  );
  await fs.writeFile(
    paths.sessionIndex,
    [
      JSON.stringify({ id: "thread-111", thread_name: "Other thread", updated_at: "2026-06-08T03:40:00.000Z" }),
      JSON.stringify({ id: "thread-222", thread_name: "Codex sidebar session visibility", updated_at: "2026-06-08T02:40:00.000Z" }),
      "",
    ].join("\n"),
  );
}

describe("restoreSidebarVisibility", () => {
  it("previews a restore without writing local Codex state", async () => {
    const paths = await fixturePaths("restore-sidebar-preview");
    await seedThread(paths);
    const unarchiveCalls: string[] = [];

    const result = await restoreSidebarVisibility(paths, "thread-222", "dry-run", {
      runCodexUnarchive: async ({ threadId }) => {
        unarchiveCalls.push(threadId);
      },
    });
    const rows = (await sqliteJsonQuery(paths.stateDb, "select archived, archived_at, updated_at_ms from threads where id = 'thread-222'")) as Array<{
      archived: number;
      archived_at: number;
      updated_at_ms: number;
    }>;

    expect(result.ok).toBe(true);
    expect(result.backupDir).toBeNull();
    expect(result.before?.archived).toBe(true);
    expect(result.after?.archived).toBe(false);
    expect(rows[0].archived).toBe(1);
    expect(rows[0].archived_at).toBe(1780104500);
    expect(unarchiveCalls).toEqual([]);
    expect(result.actions).toContain("run codex unarchive for the thread");
  });

  it("backs up state, runs codex unarchive, and moves session_index record to the top", async () => {
    const paths = await fixturePaths("restore-sidebar-apply");
    await seedThread(paths);
    const unarchiveCalls: string[] = [];

    const result = await restoreSidebarVisibility(paths, "thread-222", "restore", {
      runCodexUnarchive: async ({ threadId, cwd, codexHome }) => {
        unarchiveCalls.push(`${threadId}|${cwd}|${codexHome}`);
      },
    });
    const rows = (await sqliteJsonQuery(paths.stateDb, "select archived, archived_at, updated_at_ms, rollout_path from threads where id = 'thread-222'")) as Array<{
      archived: number;
      archived_at: number | null;
      updated_at_ms: number;
      rollout_path: string;
    }>;
    const indexLines = (await fs.readFile(paths.sessionIndex, "utf8")).trim().split(/\r?\n/).map((line) => JSON.parse(line) as { id: string; updated_at: string });
    const restoredTranscript = path.join(paths.sessionsDir, "2026", "06", "08", "rollout-2026-06-08T02-00-00-thread-222.jsonl");

    expect(result.ok).toBe(true);
    expect(result.backupDir).toMatch(/thread-222$/);
    expect(unarchiveCalls).toEqual([`thread-222|/fixture|${paths.codexHome}`]);
    expect(rows[0].archived).toBe(0);
    expect(rows[0].archived_at).toBeNull();
    expect(rows[0].updated_at_ms).toBeGreaterThan(1780104400000);
    expect(rows[0].rollout_path).toBe(restoredTranscript);
    expect(indexLines[0].id).toBe("thread-222");
    await expect(fs.access(restoredTranscript)).resolves.toBeUndefined();
    await expect(fs.access(path.join(result.backupDir as string, "state_5.sqlite"))).resolves.toBeUndefined();
    await expect(fs.access(path.join(result.backupDir as string, "session_index.jsonl"))).resolves.toBeUndefined();
    await expect(fs.access(path.join(result.backupDir as string, "transcript.jsonl"))).resolves.toBeUndefined();
  });

  it("reports codex unarchive failures without mutating thread state", async () => {
    const paths = await fixturePaths("restore-sidebar-unarchive-fail");
    await seedThread(paths);

    const result = await restoreSidebarVisibility(paths, "thread-222", "restore", {
      runCodexUnarchive: async () => {
        throw new Error("session thread-222 is archived");
      },
    });
    const rows = (await sqliteJsonQuery(paths.stateDb, "select archived, archived_at, rollout_path from threads where id = 'thread-222'")) as Array<{
      archived: number;
      archived_at: number | null;
      rollout_path: string;
    }>;

    expect(result.ok).toBe(false);
    expect(result.backupDir).toMatch(/thread-222$/);
    expect(result.warnings).toContain("session thread-222 is archived");
    expect(rows[0].archived).toBe(1);
    expect(rows[0].archived_at).toBe(1780104500);
    expect(rows[0].rollout_path).toContain("archived_sessions");
  });
});
