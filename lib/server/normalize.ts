import type { RawSessionIndexRecord, RawThreadRecord, RawTranscriptRecord, SessionDocument } from "@/lib/shared/types";
import { buildSearchableText, truncateText } from "@/lib/shared/text";
import { toIso } from "@/lib/shared/time";

export type MergeInput = {
  threadRows: RawThreadRecord[];
  indexRows: RawSessionIndexRecord[];
  transcriptRows: RawTranscriptRecord[];
};

type Draft = {
  thread?: RawThreadRecord;
  index?: RawSessionIndexRecord;
  transcript?: RawTranscriptRecord;
};

export function mergeSources(input: MergeInput): SessionDocument[] {
  const drafts = new Map<string, Draft>();

  for (const thread of input.threadRows) {
    const draft = drafts.get(thread.id) || {};
    draft.thread = thread;
    drafts.set(thread.id, draft);
  }

  for (const index of input.indexRows) {
    const draft = drafts.get(index.id) || {};
    draft.index = index;
    drafts.set(index.id, draft);
  }

  for (const transcript of input.transcriptRows) {
    const key = transcript.threadId || transcript.jsonlPath;
    const draft = drafts.get(key) || {};
    draft.transcript = transcript;
    drafts.set(key, draft);
  }

  return [...drafts.entries()]
    .map(([key, draft]) => {
      const threadId = draft.thread?.id || draft.index?.id || draft.transcript?.threadId || key;
      const title = firstNonEmpty(
        draft.thread?.title,
        draft.index?.threadName,
        draft.thread?.preview,
        draft.transcript?.messages.find((message) => message.role === "user")?.text,
        "Untitled session",
      );
      const cwd = firstNonEmpty(draft.thread?.cwd, draft.transcript?.cwd, "Unknown cwd");
      const archived = Boolean(draft.thread?.archived || draft.transcript?.archived);
      const status: SessionDocument["status"] = archived ? "archived" : "active";
      const createdAt = toIso(draft.thread?.createdAtMs) || draft.transcript?.createdAt || null;
      const updatedAt = toIso(draft.thread?.updatedAtMs) || draft.index?.updatedAt || draft.transcript?.updatedAt || createdAt || null;
      const messages = draft.transcript?.messages || [];
      const userMessages = messages.filter((message) => message.role === "user");
      const assistantMessages = messages.filter((message) => message.role === "assistant");
      const firstUserMessage = firstNonEmpty(draft.thread?.firstUserMessage, userMessages[0]?.text, "");
      const lastUserMessage = firstNonEmpty(userMessages.at(-1)?.text, firstUserMessage);
      const assistantPreview = firstNonEmpty(assistantMessages.at(-1)?.text, draft.thread?.preview, "");
      const jsonlPath = firstNonEmpty(draft.thread?.rolloutPath, draft.transcript?.jsonlPath, "") || null;
      const sourceNames: SessionDocument["sourceNames"] = [];
      if (draft.thread) sourceNames.push("threadDb");
      if (draft.index) sourceNames.push("sessionIndex");
      if (draft.transcript) sourceNames.push(archived ? "archivedTranscript" : "transcript");
      const searchableText = buildSearchableText([threadId, title, cwd, firstUserMessage, lastUserMessage, assistantPreview, jsonlPath || ""], messages);

      return {
        threadId,
        title: truncateText(title, 160),
        cwd,
        status,
        archived,
        createdAt,
        updatedAt,
        jsonlPath,
        firstUserMessage: truncateText(firstUserMessage, 280),
        lastUserMessage: truncateText(lastUserMessage, 280),
        assistantPreview: truncateText(assistantPreview, 360),
        searchableText,
        matchedSnippets: [],
        tags: buildTags({ title, cwd, text: searchableText }),
        sourceNames,
        messages,
      };
    })
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
}

function firstNonEmpty(...values: Array<string | null | undefined>): string {
  return values.find((value) => typeof value === "string" && value.trim().length > 0)?.trim() || "";
}

function buildTags(input: { title: string; cwd: string; text: string }): string[] {
  const haystack = `${input.title}\n${input.cwd}\n${input.text}`.toLowerCase();
  const tags = new Set<string>();
  const rules: Array<[string, string]> = [
    ["brain", "brain"],
    ["sealos", "sealos"],
    ["toolrelay", "toolrelay"],
    ["flowmote", "flowmote"],
    ["codex", "codex"],
    ["github", "github"],
    ["xhs", "xhs"],
    ["wechat", "wechat"],
    ["卖课", "卖课"],
    ["vibe coding", "vibe-coding"],
    ["codex ui", "codex-ui"],
    ["sidebar", "sidebar"],
    ["state_5.sqlite", "state_5.sqlite"],
    ["deploy", "deploy"],
    ["软著", "软著"],
  ];
  for (const [needle, tag] of rules) {
    if (haystack.includes(needle)) tags.add(tag);
  }
  return [...tags].sort();
}
