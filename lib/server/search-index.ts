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

export type SearchSessionsOptions = {
  limit?: number;
};

const DEFAULT_SEARCH_LIMIT = 100;
const MAX_SEARCH_LIMIT = 500;

let memoryCache: { key: string; payload: IndexPayload } | null = null;

export async function loadOrBuildIndex(paths: CodexPaths): Promise<IndexPayload> {
  const key = cacheKey(paths);
  if (memoryCache?.key === key) return memoryCache.payload;

  try {
    const raw = await fs.readFile(paths.cacheFile, "utf8");
    const payload = JSON.parse(raw) as IndexPayload;
    if (isValidCachePayload(payload, paths)) {
      memoryCache = { key, payload };
      return payload;
    }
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
  memoryCache = { key: cacheKey(paths), payload };
  return payload;
}

export function invalidateIndexCache(paths?: CodexPaths): void {
  if (!paths || memoryCache?.key === cacheKey(paths)) {
    memoryCache = null;
  }
}

export function searchSessions(payload: IndexPayload, filters: SearchFilters, options: SearchSessionsOptions = {}): SessionSearchResult[] {
  const query = filters.query.trim().toLowerCase();
  const limit = normalizeLimit(options.limit);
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
    })
    .slice(0, limit);
}

export function getSessionById(payload: IndexPayload, id: string) {
  return payload.sessions.find((candidate) => candidate.threadId === id) || null;
}

export function countSearchMatches(payload: IndexPayload, filters: SearchFilters): number {
  const query = filters.query.trim().toLowerCase();
  return payload.sessions.reduce((count, session) => {
    if (filters.cwd && session.cwd !== filters.cwd) return count;
    if (filters.archived === "active" && session.archived) return count;
    if (filters.archived === "archived" && !session.archived) return count;
    if (filters.timeBucket !== "all" && getTimeBucket(session.updatedAt) !== filters.timeBucket) return count;
    if (query && !session.searchableText.toLowerCase().includes(query)) return count;
    return count + 1;
  }, 0);
}

function cacheKey(paths: CodexPaths): string {
  return `${paths.codexHome}\n${paths.cacheFile}`;
}

function isValidCachePayload(payload: IndexPayload, paths: CodexPaths): boolean {
  return payload.version === 1 && payload.diagnostics.codexHome === paths.codexHome && payload.diagnostics.cachePath === paths.cacheFile;
}

function normalizeLimit(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_SEARCH_LIMIT;
  return Math.min(MAX_SEARCH_LIMIT, Math.max(1, Math.floor(value)));
}
