import type { TranscriptMessage } from "./types";

export function compactText(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

export function truncateText(input: string, maxLength: number): string {
  const compacted = compactText(input);
  if (compacted.length <= maxLength) return compacted;
  return `${compacted.slice(0, Math.max(0, maxLength - 1))}...`;
}

export function extractMessageText(value: unknown): string {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return "";
  return value
    .map((part) => {
      if (typeof part === "string") return part;
      if (!part || typeof part !== "object") return "";
      const record = part as Record<string, unknown>;
      if (typeof record.text === "string") return record.text;
      if (typeof record.content === "string") return record.content;
      if (typeof record.output === "string") return record.output;
      return "";
    })
    .filter(Boolean)
    .join("\n");
}

export function buildSearchableText(fields: string[], messages: TranscriptMessage[]): string {
  const messageText = messages.map((message) => `${message.role}: ${message.text}`);
  return [...fields, ...messageText].map(compactText).filter(Boolean).join("\n");
}

export function findSnippets(text: string, query: string, maxSnippets = 3): string[] {
  const normalizedQuery = compactText(query).toLowerCase();
  if (!normalizedQuery) return [];
  const haystack = text.toLowerCase();
  const snippets: string[] = [];
  let fromIndex = 0;
  while (snippets.length < maxSnippets) {
    const index = haystack.indexOf(normalizedQuery, fromIndex);
    if (index === -1) break;
    const start = Math.max(0, index - 70);
    const end = Math.min(text.length, index + normalizedQuery.length + 110);
    snippets.push(truncateText(text.slice(start, end), 220));
    fromIndex = index + normalizedQuery.length;
  }
  return snippets;
}
