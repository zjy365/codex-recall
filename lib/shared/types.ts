export type DataSourceName = "threadDb" | "sessionIndex" | "transcript" | "archivedTranscript";

export type TimeBucket = "today" | "this-week" | "this-month" | "older";

export type SourceWarning = {
  source: DataSourceName | "cache" | "filesystem" | "sqlite";
  message: string;
  path?: string;
};

export type SourceCounts = {
  dbThreads: number;
  sessionIndexRecords: number;
  transcriptFiles: number;
  archivedTranscriptFiles: number;
  mergedSessions: number;
  parseFailures: number;
};

export type Diagnostics = {
  codexHome: string;
  cachePath: string;
  indexedAt: string | null;
  counts: SourceCounts;
  warnings: SourceWarning[];
};

export type TranscriptMessage = {
  role: "user" | "assistant" | "developer" | "tool" | "system";
  text: string;
  timestamp?: string;
};

export type RawThreadRecord = {
  id: string;
  rolloutPath: string;
  createdAtMs: number | null;
  updatedAtMs: number | null;
  cwd: string;
  title: string;
  archived: boolean;
  firstUserMessage: string;
  preview: string;
};

export type RawSessionIndexRecord = {
  id: string;
  threadName: string;
  updatedAt: string | null;
};

export type RawTranscriptRecord = {
  threadId: string | null;
  jsonlPath: string;
  archived: boolean;
  cwd: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  messages: TranscriptMessage[];
  parseWarnings: SourceWarning[];
};

export type SessionDocument = {
  threadId: string;
  title: string;
  cwd: string;
  status: "active" | "archived" | "unknown";
  archived: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  jsonlPath: string | null;
  firstUserMessage: string;
  lastUserMessage: string;
  assistantPreview: string;
  searchableText: string;
  matchedSnippets: string[];
  tags: string[];
  sourceNames: DataSourceName[];
  messages: TranscriptMessage[];
};

export type SessionSearchResult = Omit<SessionDocument, "messages" | "searchableText"> & {
  score: number;
};

export type SearchFilters = {
  query: string;
  cwd: string;
  timeBucket: "all" | TimeBucket;
  archived: "all" | "active" | "archived";
};

export type SearchResponse = {
  results: SessionSearchResult[];
  totalResults: number;
  limit: number;
  diagnostics: Diagnostics;
};

export type SessionDetailResponse = {
  session: SessionDocument | null;
  diagnostics: Diagnostics;
};

export type IndexPayload = {
  version: 1;
  indexedAt: string;
  diagnostics: Diagnostics;
  sessions: SessionDocument[];
};
