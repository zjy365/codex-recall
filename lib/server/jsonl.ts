import fs from "node:fs/promises";
import type { SourceWarning } from "@/lib/shared/types";

export type JsonlReadResult = {
  records: unknown[];
  warnings: SourceWarning[];
};

export async function readJsonlFile(filePath: string): Promise<JsonlReadResult> {
  let raw = "";
  try {
    raw = await fs.readFile(filePath, "utf8");
  } catch (error) {
    return {
      records: [],
      warnings: [
        {
          source: "filesystem",
          path: filePath,
          message: error instanceof Error ? error.message : "Unable to read JSONL file",
        },
      ],
    };
  }

  const records: unknown[] = [];
  const warnings: SourceWarning[] = [];
  raw.split(/\r?\n/).forEach((line, index) => {
    if (!line.trim()) return;
    try {
      records.push(JSON.parse(line));
    } catch (error) {
      warnings.push({
        source: "filesystem",
        path: filePath,
        message: `Invalid JSON on line ${index + 1}: ${error instanceof Error ? error.message : "parse failed"}`,
      });
    }
  });
  return { records, warnings };
}
