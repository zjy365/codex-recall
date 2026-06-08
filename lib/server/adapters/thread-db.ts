import type { RawThreadRecord, SourceWarning } from "@/lib/shared/types";
import { sqliteJsonQuery } from "@/lib/server/sqlite";

type ThreadRow = {
  id?: string;
  rollout_path?: string;
  created_at_ms?: number | null;
  updated_at_ms?: number | null;
  cwd?: string;
  title?: string;
  archived?: number;
  first_user_message?: string;
  preview?: string;
};

export type ThreadDbReadResult = {
  records: RawThreadRecord[];
  warnings: SourceWarning[];
};

export async function readThreadDb(dbPath: string): Promise<ThreadDbReadResult> {
  const sql = `
    select id, rollout_path, created_at_ms, updated_at_ms, cwd, title, archived, first_user_message, preview
    from threads
    order by updated_at_ms desc, id desc
  `;
  try {
    const rows = (await sqliteJsonQuery(dbPath, sql)) as ThreadRow[];
    return {
      records: rows
        .filter((row) => row.id)
        .map((row) => ({
          id: String(row.id),
          rolloutPath: String(row.rollout_path || ""),
          createdAtMs: typeof row.created_at_ms === "number" ? row.created_at_ms : null,
          updatedAtMs: typeof row.updated_at_ms === "number" ? row.updated_at_ms : null,
          cwd: String(row.cwd || ""),
          title: String(row.title || ""),
          archived: row.archived === 1,
          firstUserMessage: String(row.first_user_message || ""),
          preview: String(row.preview || ""),
        })),
      warnings: [],
    };
  } catch (error) {
    return {
      records: [],
      warnings: [
        {
          source: "sqlite",
          path: dbPath,
          message: error instanceof Error ? error.message : "Unable to query Codex SQLite database",
        },
      ],
    };
  }
}
