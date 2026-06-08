import fs from "node:fs/promises";
import type { Dirent } from "node:fs";
import path from "node:path";
import type { RawTranscriptRecord, SourceWarning, TranscriptMessage } from "@/lib/shared/types";
import { extractMessageText } from "@/lib/shared/text";
import { readJsonlFile } from "@/lib/server/jsonl";

type CodexLine = {
  timestamp?: string;
  type?: string;
  payload?: Record<string, unknown>;
};

async function walkJsonlFiles(dir: string): Promise<{ files: string[]; warnings: SourceWarning[] }> {
  const files: string[] = [];
  const warnings: SourceWarning[] = [];

  async function walk(current: string) {
    let entries: Dirent[];
    try {
      entries = await fs.readdir(current, { withFileTypes: true });
    } catch (error) {
      warnings.push({
        source: "filesystem",
        path: current,
        message: error instanceof Error ? error.message : "Unable to read directory",
      });
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(fullPath);
      if (entry.isFile() && entry.name.endsWith(".jsonl")) files.push(fullPath);
    }
  }

  await walk(dir);
  return { files, warnings };
}

export async function readTranscriptTree(
  dir: string,
  archived: boolean,
): Promise<{ records: RawTranscriptRecord[]; warnings: SourceWarning[]; fileCount: number }> {
  const walked = await walkJsonlFiles(dir);
  const records: RawTranscriptRecord[] = [];
  const warnings: SourceWarning[] = [...walked.warnings];
  for (const file of walked.files) {
    const record = await readTranscriptFile(file, archived);
    records.push(record);
    warnings.push(...record.parseWarnings);
  }
  return { records, warnings, fileCount: walked.files.length };
}

export async function readTranscriptFile(jsonlPath: string, archived: boolean): Promise<RawTranscriptRecord> {
  const result = await readJsonlFile(jsonlPath);
  let threadId: string | null = null;
  let cwd: string | null = null;
  let createdAt: string | null = null;
  let updatedAt: string | null = null;
  const messages: TranscriptMessage[] = [];

  for (const raw of result.records) {
    const line = raw as CodexLine;
    if (line.timestamp) {
      if (!createdAt) createdAt = line.timestamp;
      updatedAt = line.timestamp;
    }
    if (line.type === "session_meta" && line.payload) {
      if (typeof line.payload.id === "string") threadId = line.payload.id;
      if (typeof line.payload.cwd === "string") cwd = line.payload.cwd;
      if (typeof line.payload.timestamp === "string") createdAt = line.payload.timestamp;
    }
    if (line.type === "response_item" && line.payload?.type === "message") {
      const role = normalizeRole(line.payload.role);
      const text = extractMessageText(line.payload.content);
      if (text) messages.push({ role, text, timestamp: line.timestamp });
    }
  }

  return {
    threadId,
    jsonlPath,
    archived,
    cwd,
    createdAt,
    updatedAt,
    messages,
    parseWarnings: result.warnings,
  };
}

function normalizeRole(value: unknown): TranscriptMessage["role"] {
  if (value === "user" || value === "assistant" || value === "developer" || value === "system") return value;
  return "tool";
}
