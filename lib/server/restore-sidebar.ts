import fs from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";
import type { CodexPaths } from "@/lib/server/codex-paths";
import { sqliteExec, sqliteJsonQuery } from "@/lib/server/sqlite";

export type RestoreSidebarMode = "dry-run" | "restore";

export type RestoreSidebarResult = {
  ok: boolean;
  mode: RestoreSidebarMode;
  threadId: string;
  changed: boolean;
  backupDir: string | null;
  before: RestoreThreadState | null;
  after: RestoreThreadState | null;
  actions: string[];
  warnings: string[];
};

export type RestoreThreadState = {
  id: string;
  title: string;
  cwd: string;
  rolloutPath: string;
  archived: boolean;
  archivedAt: number | null;
  updatedAt: number | null;
  updatedAtMs: number | null;
};

type ThreadRow = {
  id?: string;
  title?: string;
  cwd?: string;
  rollout_path?: string;
  archived?: number;
  archived_at?: number | null;
  updated_at?: number | null;
  updated_at_ms?: number | null;
};

type SessionIndexRow = {
  id?: string;
  thread_name?: string;
  updated_at?: string;
};

type CodexUnarchiveInput = {
  threadId: string;
  cwd: string;
  codexHome: string;
};

export type CodexUnarchiveRunner = (input: CodexUnarchiveInput) => Promise<void>;

export type RestoreSidebarOptions = {
  runCodexUnarchive?: CodexUnarchiveRunner;
};

export async function restoreSidebarVisibility(paths: CodexPaths, threadId: string, mode: RestoreSidebarMode, options: RestoreSidebarOptions = {}): Promise<RestoreSidebarResult> {
  const normalizedThreadId = threadId.trim();
  const warnings: string[] = [];
  const actions: string[] = [];
  const before = await readThread(paths, normalizedThreadId);

  if (!before) {
    return {
      ok: false,
      mode,
      threadId: normalizedThreadId,
      changed: false,
      backupDir: null,
      before: null,
      after: null,
      actions,
      warnings: [`Thread ${normalizedThreadId} was not found in ${paths.stateDb}.`],
    };
  }

  if (!before.rolloutPath) {
    warnings.push("Thread has no rollout path in the Codex SQLite database.");
  } else {
    try {
      await fs.access(before.rolloutPath);
    } catch {
      warnings.push(`Transcript file was not found: ${before.rolloutPath}`);
    }
  }

  const now = new Date();
  const nowSec = Math.floor(now.getTime() / 1000);
  const nowMs = now.getTime();
  const nowIso = now.toISOString();
  const restoredRolloutPath = resolveRestoredRolloutPath(paths, before.rolloutPath);
  const needsDbUpdate = before.archived || before.archivedAt !== null || before.updatedAt !== nowSec || before.updatedAtMs !== nowMs;
  const shouldRunCodexUnarchive = before.archived || isInside(before.rolloutPath, paths.archivedSessionsDir);
  if (shouldRunCodexUnarchive) {
    actions.push("run codex unarchive for the thread");
  }
  actions.push(before.archived ? "mark thread as active in state_5.sqlite" : "refresh thread recency in state_5.sqlite");
  actions.push("clear archived_at in state_5.sqlite");
  if (restoredRolloutPath !== before.rolloutPath) {
    actions.push("move transcript from archived_sessions to sessions");
  }
  actions.push("update session_index.jsonl recency and title");

  if (mode === "dry-run") {
    return {
      ok: true,
      mode,
      threadId: normalizedThreadId,
      changed: false,
      backupDir: null,
      before,
      after: {
        ...before,
        archived: false,
        archivedAt: null,
        updatedAt: nowSec,
        updatedAtMs: nowMs,
        rolloutPath: restoredRolloutPath,
      },
      actions,
      warnings,
    };
  }

  const backupDir = await createBackup(paths, normalizedThreadId, before.rolloutPath);
  if (shouldRunCodexUnarchive) {
    const runCodexUnarchive = options.runCodexUnarchive ?? defaultCodexUnarchive;
    try {
      await runCodexUnarchive({ threadId: normalizedThreadId, cwd: before.cwd, codexHome: paths.codexHome });
    } catch (error) {
      return {
        ok: false,
        mode,
        threadId: normalizedThreadId,
        changed: false,
        backupDir,
        before,
        after: before,
        actions,
        warnings: [...warnings, errorMessage(error)],
      };
    }
  }
  const afterUnarchive = (await readThread(paths, normalizedThreadId)) ?? before;
  const rolloutPathAfterUnarchive = afterUnarchive.rolloutPath || before.rolloutPath;
  const activeRolloutPath = await restoreTranscriptPath(rolloutPathAfterUnarchive, resolveRestoredRolloutPath(paths, rolloutPathAfterUnarchive));
  await updateThread(paths, normalizedThreadId, nowSec, nowMs, activeRolloutPath);
  await upsertSessionIndex(paths.sessionIndex, {
    id: normalizedThreadId,
    thread_name: afterUnarchive.title || before.title || normalizedThreadId,
    updated_at: nowIso,
  });
  const after = await readThread(paths, normalizedThreadId);

  return {
    ok: true,
    mode,
    threadId: normalizedThreadId,
    changed: needsDbUpdate || true,
    backupDir,
    before,
    after,
    actions,
    warnings,
  };
}

async function readThread(paths: CodexPaths, threadId: string): Promise<RestoreThreadState | null> {
  const rows = (await sqliteJsonQuery(
    paths.stateDb,
    `
      select id, title, cwd, rollout_path, archived, archived_at, updated_at, updated_at_ms
      from threads
      where id = ${sqlString(threadId)}
      limit 1
    `,
  )) as ThreadRow[];
  const row = rows[0];
  if (!row?.id) return null;
  return {
    id: String(row.id),
    title: String(row.title || ""),
    cwd: String(row.cwd || ""),
    rolloutPath: String(row.rollout_path || ""),
    archived: row.archived === 1,
    archivedAt: typeof row.archived_at === "number" ? row.archived_at : null,
    updatedAt: typeof row.updated_at === "number" ? row.updated_at : null,
    updatedAtMs: typeof row.updated_at_ms === "number" ? row.updated_at_ms : null,
  };
}

async function createBackup(paths: CodexPaths, threadId: string, transcriptPath: string): Promise<string> {
  const stamp = new Date().toISOString().replaceAll(":", "-").replace(/\.\d{3}Z$/, "Z");
  const backupDir = path.join(paths.cacheDir, "backups", `${stamp}-${threadId}`);
  await fs.mkdir(backupDir, { recursive: true });
  await copyIfExists(paths.stateDb, path.join(backupDir, "state_5.sqlite"));
  await copyIfExists(paths.sessionIndex, path.join(backupDir, "session_index.jsonl"));
  if (transcriptPath) {
    await copyIfExists(transcriptPath, path.join(backupDir, "transcript.jsonl"));
  }
  await fs.writeFile(
    path.join(backupDir, "manifest.json"),
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        threadId,
        source: {
          stateDb: paths.stateDb,
          sessionIndex: paths.sessionIndex,
          transcript: transcriptPath || null,
        },
      },
      null,
      2,
    ),
  );
  return backupDir;
}

async function copyIfExists(from: string, to: string): Promise<void> {
  try {
    await fs.copyFile(from, to);
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
    if (code !== "ENOENT") throw error;
  }
}

async function updateThread(paths: CodexPaths, threadId: string, updatedAt: number, updatedAtMs: number, rolloutPath: string): Promise<void> {
  await sqliteExec(
    paths.stateDb,
    `
      update threads
      set archived = 0,
          archived_at = null,
          updated_at = ${updatedAt},
          updated_at_ms = ${updatedAtMs},
          rollout_path = ${sqlString(rolloutPath)}
      where id = ${sqlString(threadId)};
    `,
  );
}

async function restoreTranscriptPath(currentPath: string, restoredPath: string): Promise<string> {
  if (!currentPath || currentPath === restoredPath) return currentPath;
  await fs.mkdir(path.dirname(restoredPath), { recursive: true });
  try {
    await fs.access(restoredPath);
    await fs.rm(currentPath, { force: true });
    return restoredPath;
  } catch {
    await fs.rename(currentPath, restoredPath);
    return restoredPath;
  }
}

function resolveRestoredRolloutPath(paths: CodexPaths, rolloutPath: string): string {
  if (!rolloutPath || !isInside(rolloutPath, paths.archivedSessionsDir)) return rolloutPath;
  const basename = path.basename(rolloutPath);
  const match = basename.match(/^rollout-(\d{4})-(\d{2})-(\d{2})T/);
  if (!match) return path.join(paths.sessionsDir, basename);
  const [, year, month, day] = match;
  return path.join(paths.sessionsDir, year, month, day, basename);
}

function isInside(candidate: string, parent: string): boolean {
  const relative = path.relative(parent, candidate);
  return relative.length > 0 && !relative.startsWith("..") && !path.isAbsolute(relative);
}

async function defaultCodexUnarchive(input: CodexUnarchiveInput): Promise<void> {
  const bin = process.env.CODEX_RECALL_CODEX_BIN || process.env.CODEX_BIN || "codex";
  await new Promise<void>((resolve, reject) => {
    const child = spawn(bin, ["unarchive", input.threadId], {
      env: { ...process.env, CODEX_HOME: input.codexHome },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", (error) => {
      reject(new Error(`Failed to run ${bin} unarchive: ${error.message}`));
    });
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      const output = `${stderr}\n${stdout}`.trim();
      reject(new Error(output || `${bin} unarchive exited with code ${code}`));
    });
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "codex unarchive failed.";
}

async function upsertSessionIndex(sessionIndexPath: string, row: Required<SessionIndexRow>): Promise<void> {
  let rows: SessionIndexRow[] = [];
  try {
    const raw = await fs.readFile(sessionIndexPath, "utf8");
    rows = raw
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line) as SessionIndexRow);
  } catch (error) {
    const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
    if (code !== "ENOENT") throw error;
  }

  const withoutTarget = rows.filter((candidate) => candidate.id !== row.id);
  const nextRows = [row, ...withoutTarget].sort((a, b) => new Date(String(b.updated_at || 0)).getTime() - new Date(String(a.updated_at || 0)).getTime());
  const body = `${nextRows.map((candidate) => JSON.stringify(candidate)).join("\n")}\n`;
  await fs.mkdir(path.dirname(sessionIndexPath), { recursive: true });
  await fs.writeFile(sessionIndexPath, body, "utf8");
}

function sqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}
