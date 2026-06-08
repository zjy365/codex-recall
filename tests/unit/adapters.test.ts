import path from "node:path";
import { describe, expect, it } from "vitest";
import { readSessionIndex } from "@/lib/server/adapters/session-index";
import { readTranscriptFile, readTranscriptTree } from "@/lib/server/adapters/transcripts";

const fixtureHome = path.join(process.cwd(), "tests/fixtures/codex-home");

describe("session index adapter", () => {
  it("maps snake_case session_index records to camelCase records", async () => {
    const result = await readSessionIndex(path.join(fixtureHome, "session_index.jsonl"));
    expect(result.records).toEqual([
      { id: "thread-111", threadName: "卖课与 Vibe Coding 人设", updatedAt: "2026-06-08T03:40:00.000Z" },
      { id: "thread-222", threadName: "Codex sidebar session visibility", updatedAt: "2026-06-08T02:40:00.000Z" },
    ]);
  });
});

describe("transcript adapter", () => {
  it("extracts metadata and messages from an active transcript", async () => {
    const filePath = path.join(fixtureHome, "sessions/2026/06/08/rollout-sell-course-111.jsonl");
    const record = await readTranscriptFile(filePath, false);
    expect(record.threadId).toBe("thread-111");
    expect(record.cwd).toBe("/Users/jingyang/work/flowmote");
    expect(record.archived).toBe(false);
    expect(record.messages.map((message) => message.role)).toEqual(["user", "assistant"]);
    expect(record.messages[0].text).toContain("卖课");
  });

  it("reads archived transcripts separately", async () => {
    const result = await readTranscriptTree(path.join(fixtureHome, "archived_sessions"), true);
    expect(result.records).toHaveLength(1);
    expect(result.records[0].archived).toBe(true);
    expect(result.records[0].messages[0].text).toContain("侧边栏");
  });
});
