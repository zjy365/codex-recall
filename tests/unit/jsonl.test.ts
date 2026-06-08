import path from "node:path";
import { describe, expect, it } from "vitest";
import { readJsonlFile } from "@/lib/server/jsonl";

describe("readJsonlFile", () => {
  it("parses JSONL and reports invalid lines without throwing", async () => {
    const fixture = path.join(process.cwd(), "tests/fixtures/codex-home/session_index.jsonl");
    const result = await readJsonlFile(fixture);
    expect(result.records).toHaveLength(2);
    expect(result.warnings).toEqual([]);
  });

  it("returns a warning when the file is missing", async () => {
    const result = await readJsonlFile("/tmp/missing-codex-session-index.jsonl");
    expect(result.records).toEqual([]);
    expect(result.warnings[0].source).toBe("filesystem");
  });
});
