import fs from "node:fs/promises";
import type { CodexPaths } from "@/lib/server/codex-paths";
import { readSessionIndex } from "@/lib/server/adapters/session-index";
import { readThreadDb } from "@/lib/server/adapters/thread-db";
import { readTranscriptTree } from "@/lib/server/adapters/transcripts";
import { mergeSources } from "@/lib/server/normalize";
import { findSnippets } from "@/lib/shared/text";
import { getTimeBucket } from "@/lib/shared/time";
import type { Diagnostics, IndexPayload, RawThreadRecord, SearchFilters, SessionSearchResult } from "@/lib/shared/types";

export type BuildIndexOverrides = {
  threadRows?: RawThreadRecord[];
};

export async function loadOrBuildIndex(paths: CodexPaths): Promise<IndexPayload> {
  try {
    const raw = await fs.readFile(paths.cacheFile, "utf8");
    const payload = JSON.parse(raw) as IndexPayload;
    if (payload.version === 1 && payload.diagnostics.codexHome === paths.codexHome && payload.diagnostics.cachePath === paths.cacheFile) return payload;
  } catch {
    return buildIndex(paths);
  }
  return buildIndex(paths);
}

export async function buildIndex(paths: CodexPaths, overrides: BuildIndexOverrides = {}): Promise<IndexPayload> {
  await fs.mkdir(paths.cacheDir, { recursive: true });
  const [threadDb, sessionIndex, transcripts, archivedTranscripts] = await Promise.all([
    overrides.threadRows ? Promise.resolve({ records: overrides.threadRows, warnings: [] }) : readThreadDb(paths.stateDb),
    readSessionIndex(paths.sessionIndex),
    readTranscriptTree(paths.sessionsDir, false),
    readTranscriptTree(paths.archivedSessionsDir, true),
  ]);

  const sessions = mergeSources({
    threadRows: threadDb.records,
    indexRows: sessionIndex.records,
    transcriptRows: [...transcripts.records, ...archivedTranscripts.records],
  });
  const warnings = [...threadDb.warnings, ...sessionIndex.warnings, ...transcripts.warnings, ...archivedTranscripts.warnings];

  const diagnostics: Diagnostics = {
    codexHome: paths.codexHome,
    cachePath: paths.cacheFile,
    indexedAt: new Date().toISOString(),
    counts: {
      dbThreads: threadDb.records.length,
      sessionIndexRecords: sessionIndex.records.length,
      transcriptFiles: transcripts.fileCount,
      archivedTranscriptFiles: archivedTranscripts.fileCount,
      mergedSessions: sessions.length,
      parseFailures: warnings.length,
    },
    warnings,
  };

  const payload: IndexPayload = {
    version: 1,
    indexedAt: diagnostics.indexedAt || new Date().toISOString(),
    diagnostics,
    sessions,
  };
  await fs.writeFile(paths.cacheFile, JSON.stringify(payload, null, 2));
  return payload;
}

export function searchSessions(payload: IndexPayload, filters: SearchFilters): SessionSearchResult[] {
  const query = filters.query.trim().toLowerCase();
  return payload.sessions
    .filter((session) => {
      if (filters.cwd && session.cwd !== filters.cwd) return false;
      if (filters.archived === "active" && session.archived) return false;
      if (filters.archived === "archived" && !session.archived) return false;
      if (filters.timeBucket !== "all" && getTimeBucket(session.updatedAt) !== filters.timeBucket) return false;
      if (query && !session.searchableText.toLowerCase().includes(query)) return false;
      return true;
    })
    .map((session) => {
      const snippets = query ? findSnippets(session.searchableText, filters.query) : [];
      const titleHit = query && session.title.toLowerCase().includes(query) ? 15 : 0;
      const cwdHit = query && session.cwd.toLowerCase().includes(query) ? 8 : 0;
      const contentHit = snippets.length * 5;
      const recency = session.updatedAt ? Math.min(5, Math.max(0, new Date(session.updatedAt).getTime() / 10_000_000_000_000)) : 0;
      const { messages: _messages, searchableText: _searchableText, ...rest } = session;
      void _messages;
      void _searchableText;
      return { ...rest, matchedSnippets: snippets, score: titleHit + cwdHit + contentHit + recency };
    })
    .sort((a, b) => {
      if (query && b.score !== a.score) return b.score - a.score;
      return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    });
}
