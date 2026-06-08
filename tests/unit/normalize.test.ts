import { describe, expect, it } from "vitest";
import { mergeSources } from "@/lib/server/normalize";

describe("mergeSources", () => {
  it("merges DB, session_index, and transcript records by thread id", () => {
    const sessions = mergeSources({
      threadRows: [
        {
          id: "thread-111",
          rolloutPath: "/tmp/rollout-sell-course-111.jsonl",
          createdAtMs: 1791187200000,
          updatedAtMs: 1791190800000,
          cwd: "/Users/jingyang/work/flowmote",
          title: "卖课与 Vibe Coding 人设",
          archived: false,
          firstUserMessage: "我们之前讨论卖课的事情吧",
          preview: "卖课 / Vibe Coding persona",
        },
      ],
      indexRows: [{ id: "thread-111", threadName: "卖课与 Vibe Coding 人设", updatedAt: "2026-06-08T03:40:00.000Z" }],
      transcriptRows: [
        {
          threadId: "thread-111",
          jsonlPath: "/tmp/rollout-sell-course-111.jsonl",
          archived: false,
          cwd: "/Users/jingyang/work/flowmote",
          createdAt: "2026-06-08T03:00:00.000Z",
          updatedAt: "2026-06-08T03:02:00.000Z",
          messages: [
            { role: "user", text: "我本机应该有一个回话，讨论卖课的事情吧" },
            { role: "assistant", text: "Vibe Coding 人设和课程定位可以作为关键词。" },
          ],
          parseWarnings: [],
        },
      ],
    });
    expect(sessions).toHaveLength(1);
    expect(sessions[0].threadId).toBe("thread-111");
    expect(sessions[0].tags).toEqual(expect.arrayContaining(["flowmote", "vibe-coding", "卖课"]));
    expect(sessions[0].firstUserMessage).toContain("卖课");
    expect(sessions[0].assistantPreview).toContain("Vibe Coding");
  });
});
