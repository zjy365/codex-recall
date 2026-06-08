import type { RawSessionIndexRecord, SourceWarning } from "@/lib/shared/types";
import { readJsonlFile } from "@/lib/server/jsonl";

type SessionIndexLine = {
  id?: string;
  thread_name?: string;
  updated_at?: string;
};

export type SessionIndexReadResult = {
  records: RawSessionIndexRecord[];
  warnings: SourceWarning[];
};

export async function readSessionIndex(filePath: string): Promise<SessionIndexReadResult> {
  const result = await readJsonlFile(filePath);
  const records = result.records
    .map((record) => record as SessionIndexLine)
    .filter((record) => typeof record.id === "string")
    .map((record) => ({
      id: String(record.id),
      threadName: String(record.thread_name || ""),
      updatedAt: typeof record.updated_at === "string" ? record.updated_at : null,
    }));
  return { records, warnings: result.warnings };
}
