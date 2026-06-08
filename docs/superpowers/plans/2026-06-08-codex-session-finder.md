# Codex Session Finder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a read-only localhost web UI that indexes and searches local Codex sessions across SQLite, `session_index.jsonl`, active JSONL transcripts, and archived JSONL transcripts.

**Architecture:** A Next.js App Router application provides the localhost UI and Node.js route handlers. Server-only adapters read Codex local data in read-only mode, normalize records into a unified session model, build a file-backed JSON search cache under the tool's own data directory, and expose query/detail/diagnostics APIs to the React UI.

**Tech Stack:** Next.js 16.2.2, React 19.2.4, TypeScript 5, Node.js built-ins, `sqlite3` CLI in read-only mode, Vitest, Playwright, lucide-react.

---

## Project Root

All paths in this plan are relative to:

`/Users/jingyang/Documents/Codex/2026-06-08/new-chat/work/codex-session-finder`

## Source Spec

- `docs/codex-session-finder-prd.zh.md`
- `docs/codex-session-finder-design.zh.md`
- `docs/codex-session-finder-design.md`

## Implementation Decision

Use a standalone Next.js app in this directory rather than modifying `work/pi-web`.

Reasons:

- `pi-web` is a useful local UI reference, but its session reader is coupled to `@earendil-works/pi-coding-agent`.
- This project needs Codex-specific adapters for `~/.codex/state_5.sqlite`, `~/.codex/session_index.jsonl`, `~/.codex/sessions/**/*.jsonl`, and `~/.codex/archived_sessions/**/*.jsonl`.
- Keeping a separate app prevents the scope from drifting into running-agent control.

Rejected alternative:

- Fork `work/pi-web` and replace its session layer. This would ship faster visually, but it carries unrelated chat, file explorer, model config, and agent-control surface into a product that must stay a read-only history finder.

## Data Flow

```text
Codex local data
  ~/.codex/state_5.sqlite
  ~/.codex/session_index.jsonl
  ~/.codex/sessions/**/*.jsonl
  ~/.codex/archived_sessions/**/*.jsonl
        |
        v
server-only adapters
        |
        v
normalizer and merger
        |
        v
JSON index cache under ~/Library/Application Support/codex-session-finder
        |
        v
Next.js route handlers
        |
        v
localhost React UI
```

## Files To Create

- `package.json`: scripts, dependencies, bin entry.
- `tsconfig.json`: TypeScript settings.
- `.gitignore`: generated artifact exclusions.
- `next.config.ts`: Next config with project-local Turbopack root.
- `eslint.config.mjs`: lint config.
- `vitest.config.ts`: unit test config.
- `playwright.config.ts`: browser verification config.
- `bin/codex-session-finder.js`: CLI launcher that starts Next on `127.0.0.1`.
- `app/layout.tsx`: app shell metadata.
- `app/page.tsx`: main finder UI.
- `app/globals.css`: dense work-tool UI styling.
- `app/api/index/route.ts`: rebuild index endpoint.
- `app/api/search/route.ts`: search endpoint.
- `app/api/sessions/[id]/route.ts`: detail endpoint.
- `app/api/diagnostics/route.ts`: diagnostics endpoint.
- `lib/server/codex-paths.ts`: Codex data path resolution.
- `lib/server/jsonl.ts`: JSONL parsing.
- `lib/server/sqlite.ts`: read-only SQLite query wrapper through `sqlite3`.
- `lib/server/adapters/thread-db.ts`: `threads` table adapter.
- `lib/server/adapters/session-index.ts`: `session_index.jsonl` adapter.
- `lib/server/adapters/transcripts.ts`: active and archived transcript adapter.
- `lib/server/normalize.ts`: merge rules and deterministic tags.
- `lib/server/search-index.ts`: cache build, load, incremental refresh, search.
- `lib/shared/types.ts`: shared API and UI types.
- `lib/shared/time.ts`: time bucket helpers.
- `lib/shared/text.ts`: snippets and content extraction helpers.
- `components/SearchShell.tsx`: client UI controller.
- `components/FilterSidebar.tsx`: project/time/status filters.
- `components/ResultList.tsx`: result list.
- `components/SessionDetail.tsx`: session preview and copy actions.
- `components/DiagnosticsStrip.tsx`: source counts and warnings.
- `components/EmptyState.tsx`: differentiated empty states.
- `tests/fixtures/codex-home/state_5.fixture.json`: SQLite query fixture output.
- `tests/fixtures/codex-home/session_index.jsonl`: index fixture.
- `tests/fixtures/codex-home/sessions/2026/06/08/rollout-卖课-111.jsonl`: active transcript fixture.
- `tests/fixtures/codex-home/archived_sessions/rollout-sidebar-222.jsonl`: archived transcript fixture.
- `tests/unit/jsonl.test.ts`: JSONL parser tests.
- `tests/unit/normalize.test.ts`: merge and tagging tests.
- `tests/unit/search-index.test.ts`: index and search tests.
- `tests/unit/codex-paths.test.ts`: path override tests.
- `tests/e2e/finder.spec.ts`: browser smoke checks.
- `docs/verification.md`: manual verification checklist.

## Files To Modify

- `README.md`: add development commands and plan link.

## External Dependencies

- Node.js and npm are required to install and run the app.
- Local `sqlite3` CLI is required for v1 SQLite reads.
- No OpenAI API key is required.
- No GitHub token is required.
- No cloud service is required.
- No browser extension is required.

## Task 1: Scaffold The Next.js Project

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `eslint.config.mjs`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `app/layout.tsx`
- Create: `app/globals.css`
- Modify: `README.md`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "codex-session-finder",
  "version": "0.1.0",
  "private": true,
  "description": "Localhost-only read-only browser for local Codex sessions.",
  "bin": {
    "codex-session-finder": "bin/codex-session-finder.js"
  },
  "scripts": {
    "dev": "next dev -H 127.0.0.1 -p 32117",
    "build": "next build",
    "start": "next start -H 127.0.0.1 -p 32117",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "check": "npm run test && npm run build"
  },
  "dependencies": {
    "lucide-react": "^0.556.0",
    "next": "16.2.2",
    "react": "^19.2.4",
    "react-dom": "^19.2.4"
  },
  "devDependencies": {
    "@playwright/test": "^1.57.0",
    "@eslint/eslintrc": "^3.3.3",
    "@types/node": "^25.0.0",
    "@types/react": "^19.2.7",
    "@types/react-dom": "^19.2.3",
    "eslint": "^9.39.1",
    "eslint-config-next": "16.2.2",
    "typescript": "^5.9.3",
    "vitest": "^4.0.15"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "es2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Create `next.config.ts`**

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
```

- [ ] **Step 4: Create `eslint.config.mjs`**

```js
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const compat = new FlatCompat({ baseDirectory: __dirname });

export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [".next/**", "node_modules/**", "test-results/**", "playwright-report/**"],
  },
];
```

- [ ] **Step 5: Create `vitest.config.ts`**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": new URL(".", import.meta.url).pathname,
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
});
```

- [ ] **Step 6: Create `playwright.config.ts`**

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:32117",
    reuseExistingServer: true,
  },
  use: {
    baseURL: "http://127.0.0.1:32117",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
});
```

- [ ] **Step 7: Create `app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codex Session Finder",
  description: "Read-only local browser for Codex session history",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 8: Create `app/globals.css`**

```css
:root {
  color-scheme: light;
  --bg: #f7f7f2;
  --panel: #ffffff;
  --panel-subtle: #f0f2ec;
  --ink: #171914;
  --muted: #62685d;
  --line: #d9ddcf;
  --accent: #0f766e;
  --accent-weak: #d9f3ee;
  --warn: #9a4f00;
  --warn-bg: #fff0d8;
  --danger: #a33a2b;
  --shadow: 0 1px 2px rgba(23, 25, 20, 0.08);
}

* {
  box-sizing: border-box;
}

html,
body {
  min-height: 100%;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  letter-spacing: 0;
}

button,
input,
select {
  font: inherit;
}

button {
  cursor: pointer;
}

.app-frame {
  display: grid;
  grid-template-rows: auto 1fr;
  min-height: 100vh;
}

.topbar {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) auto;
  gap: 12px;
  align-items: center;
  border-bottom: 1px solid var(--line);
  background: var(--panel);
  padding: 12px 16px;
}

.search-input {
  width: 100%;
  height: 42px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  color: var(--ink);
  padding: 0 12px;
}

.main-grid {
  display: grid;
  grid-template-columns: 260px minmax(360px, 520px) minmax(420px, 1fr);
  min-height: 0;
}

.sidebar,
.results,
.detail {
  min-height: 0;
  overflow: auto;
  border-right: 1px solid var(--line);
}

.sidebar {
  background: var(--panel-subtle);
  padding: 14px;
}

.results {
  background: var(--bg);
}

.detail {
  border-right: 0;
  background: var(--panel);
}

.section-title {
  margin: 0 0 8px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.result-card {
  display: grid;
  gap: 8px;
  width: 100%;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: transparent;
  color: inherit;
  padding: 14px 16px;
  text-align: left;
}

.result-card[data-selected="true"] {
  background: var(--accent-weak);
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--muted);
  font-size: 12px;
}

.tag {
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 2px 7px;
  background: #fff;
  color: var(--muted);
  font-size: 12px;
}

.detail-inner {
  display: grid;
  gap: 16px;
  padding: 18px;
}

.copy-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.icon-button,
.text-button {
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  color: var(--ink);
  min-height: 34px;
  padding: 6px 10px;
}

.text-button[data-primary="true"] {
  border-color: var(--accent);
  background: var(--accent);
  color: #fff;
}

.warning {
  border: 1px solid #e7c077;
  border-radius: 6px;
  background: var(--warn-bg);
  color: var(--warn);
  padding: 8px 10px;
}

.empty {
  display: grid;
  place-items: center;
  min-height: 280px;
  color: var(--muted);
  padding: 24px;
  text-align: center;
}

pre {
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fbfbf7;
  padding: 12px;
  white-space: pre-wrap;
}

@media (max-width: 980px) {
  .main-grid {
    grid-template-columns: 1fr;
  }

  .sidebar,
  .results,
  .detail {
    border-right: 0;
    border-bottom: 1px solid var(--line);
    max-height: none;
  }
}
```

- [ ] **Step 9: Update `README.md`**

Add these sections after `## Current Decision`:

```md
## Development

```fish
npm install
npm run dev
```

The dev server binds to `127.0.0.1:32117`.

## Implementation Plan

- [Superpowers implementation plan](docs/superpowers/plans/2026-06-08-codex-session-finder.md)
```

- [ ] **Step 10: Install dependencies**

Run:

```fish
npm install
```

Expected:

```text
added ... packages
```

- [ ] **Step 11: Run initial checks**

Run:

```fish
npm run build
```

Expected:

```text
Compiled successfully
```

- [ ] **Step 12: Commit**

```fish
git add .gitignore package.json package-lock.json tsconfig.json next.config.ts eslint.config.mjs vitest.config.ts playwright.config.ts app/layout.tsx app/globals.css README.md
git commit -m "chore: scaffold codex session finder"
```

## Task 2: Define Shared Types And Fixtures

**Files:**
- Create: `lib/shared/types.ts`
- Create: `lib/shared/time.ts`
- Create: `lib/shared/text.ts`
- Create: `tests/fixtures/codex-home/state_5.fixture.json`
- Create: `tests/fixtures/codex-home/session_index.jsonl`
- Create: `tests/fixtures/codex-home/sessions/2026/06/08/rollout-卖课-111.jsonl`
- Create: `tests/fixtures/codex-home/archived_sessions/rollout-sidebar-222.jsonl`

- [ ] **Step 1: Create `lib/shared/types.ts`**

```ts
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
```

- [ ] **Step 2: Create `lib/shared/time.ts`**

```ts
import type { TimeBucket } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function toIso(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const date = typeof value === "number" ? new Date(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function getTimeBucket(iso: string | null, now = new Date()): TimeBucket {
  if (!iso) return "older";
  const value = new Date(iso).getTime();
  if (Number.isNaN(value)) return "older";
  const diff = now.getTime() - value;
  if (diff < DAY_MS) return "today";
  if (diff < DAY_MS * 7) return "this-week";
  if (diff < DAY_MS * 31) return "this-month";
  return "older";
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return "Unknown";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
```

- [ ] **Step 3: Create `lib/shared/text.ts`**

```ts
import type { TranscriptMessage } from "./types";

export function compactText(input: string): string {
  return input.replace(/\s+/g, " ").trim();
}

export function truncateText(input: string, maxLength: number): string {
  const compacted = compactText(input);
  if (compacted.length <= maxLength) return compacted;
  return `${compacted.slice(0, Math.max(0, maxLength - 1))}…`;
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
```

- [ ] **Step 4: Create fixture `tests/fixtures/codex-home/state_5.fixture.json`**

```json
[
  {
    "id": "thread-111",
    "rollout_path": "/fixture/sessions/2026/06/08/rollout-卖课-111.jsonl",
    "created_at_ms": 1791187200000,
    "updated_at_ms": 1791190800000,
    "cwd": "/Users/jingyang/work/flowmote",
    "title": "卖课与 Vibe Coding 人设",
    "archived": 0,
    "first_user_message": "我们之前讨论卖课的事情吧",
    "preview": "卖课 / Vibe Coding persona"
  },
  {
    "id": "thread-222",
    "rollout_path": "/fixture/archived_sessions/rollout-sidebar-222.jsonl",
    "created_at_ms": 1791100800000,
    "updated_at_ms": 1791104400000,
    "cwd": "/Users/jingyang/Documents/Codex",
    "title": "Codex sidebar session visibility",
    "archived": 1,
    "first_user_message": "codex app 在这个方面是有缺陷的",
    "preview": "sidebar search not loading older sessions"
  }
]
```

- [ ] **Step 5: Create fixture `tests/fixtures/codex-home/session_index.jsonl`**

```jsonl
{"id":"thread-111","thread_name":"卖课与 Vibe Coding 人设","updated_at":"2026-06-08T03:40:00.000Z"}
{"id":"thread-222","thread_name":"Codex sidebar session visibility","updated_at":"2026-06-08T02:40:00.000Z"}
```

- [ ] **Step 6: Create fixture `tests/fixtures/codex-home/sessions/2026/06/08/rollout-卖课-111.jsonl`**

```jsonl
{"timestamp":"2026-06-08T03:00:00.000Z","type":"session_meta","payload":{"id":"thread-111","timestamp":"2026-06-08T03:00:00.000Z","cwd":"/Users/jingyang/work/flowmote","originator":"Codex Desktop"}}
{"timestamp":"2026-06-08T03:01:00.000Z","type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"我本机应该有一个回话，讨论卖课的事情吧"}]}}
{"timestamp":"2026-06-08T03:02:00.000Z","type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"可以通过 Vibe Coding 人设、课程定位和历史 thread 找回。"}]}}
```

- [ ] **Step 7: Create fixture `tests/fixtures/codex-home/archived_sessions/rollout-sidebar-222.jsonl`**

```jsonl
{"timestamp":"2026-06-08T02:00:00.000Z","type":"session_meta","payload":{"id":"thread-222","timestamp":"2026-06-08T02:00:00.000Z","cwd":"/Users/jingyang/Documents/Codex","originator":"flowmote-bridge"}}
{"timestamp":"2026-06-08T02:01:00.000Z","type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"codex app 侧边栏只能展示有限的 session 信息"}]}}
{"timestamp":"2026-06-08T02:02:00.000Z","type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"需要一个 localhost UI 来浏览和搜索 sidebar 没显示的旧会话。"}]}}
```

- [ ] **Step 8: Commit**

```fish
git add lib/shared tests/fixtures
git commit -m "test: add session finder fixtures and shared types"
```

## Task 3: Implement JSONL Parsing And Codex Path Resolution

**Files:**
- Create: `lib/server/codex-paths.ts`
- Create: `lib/server/jsonl.ts`
- Create: `tests/unit/codex-paths.test.ts`
- Create: `tests/unit/jsonl.test.ts`

- [ ] **Step 1: Write `tests/unit/codex-paths.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { resolveCodexPaths } from "@/lib/server/codex-paths";

describe("resolveCodexPaths", () => {
  it("uses CODEX_HOME when provided", () => {
    const paths = resolveCodexPaths({ CODEX_HOME: "/tmp/codex-home", HOME: "/Users/example" });
    expect(paths.codexHome).toBe("/tmp/codex-home");
    expect(paths.stateDb).toBe("/tmp/codex-home/state_5.sqlite");
    expect(paths.sessionIndex).toBe("/tmp/codex-home/session_index.jsonl");
    expect(paths.sessionsDir).toBe("/tmp/codex-home/sessions");
    expect(paths.archivedSessionsDir).toBe("/tmp/codex-home/archived_sessions");
  });

  it("falls back to HOME/.codex", () => {
    const paths = resolveCodexPaths({ HOME: "/Users/example" });
    expect(paths.codexHome).toBe("/Users/example/.codex");
  });
});
```

- [ ] **Step 2: Create `lib/server/codex-paths.ts`**

```ts
import os from "node:os";
import path from "node:path";

export type CodexPaths = {
  codexHome: string;
  stateDb: string;
  sessionIndex: string;
  sessionsDir: string;
  archivedSessionsDir: string;
  globalState: string;
  cacheDir: string;
  cacheFile: string;
};

export function resolveCodexPaths(env: NodeJS.ProcessEnv = process.env): CodexPaths {
  const home = env.HOME || os.homedir();
  const codexHome = env.CODEX_HOME || path.join(home, ".codex");
  const cacheDir = path.join(home, "Library", "Application Support", "codex-session-finder");
  return {
    codexHome,
    stateDb: path.join(codexHome, "state_5.sqlite"),
    sessionIndex: path.join(codexHome, "session_index.jsonl"),
    sessionsDir: path.join(codexHome, "sessions"),
    archivedSessionsDir: path.join(codexHome, "archived_sessions"),
    globalState: path.join(home, ".codex-global-state.json"),
    cacheDir,
    cacheFile: path.join(cacheDir, "index.json"),
  };
}
```

- [ ] **Step 3: Write `tests/unit/jsonl.test.ts`**

```ts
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
```

- [ ] **Step 4: Create `lib/server/jsonl.ts`**

```ts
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
      warnings: [{
        source: "filesystem",
        path: filePath,
        message: error instanceof Error ? error.message : "Unable to read JSONL file",
      }],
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
```

- [ ] **Step 5: Run tests**

Run:

```fish
npm run test -- tests/unit/codex-paths.test.ts tests/unit/jsonl.test.ts
```

Expected:

```text
2 passed
2 passed
```

- [ ] **Step 6: Commit**

```fish
git add lib/server/codex-paths.ts lib/server/jsonl.ts tests/unit/codex-paths.test.ts tests/unit/jsonl.test.ts
git commit -m "feat: add codex path and jsonl readers"
```

## Task 4: Implement Read-Only Adapters

**Files:**
- Create: `lib/server/sqlite.ts`
- Create: `lib/server/adapters/thread-db.ts`
- Create: `lib/server/adapters/session-index.ts`
- Create: `lib/server/adapters/transcripts.ts`
- Create: `tests/unit/adapters.test.ts`

- [ ] **Step 1: Write adapter tests**

Create `tests/unit/adapters.test.ts`:

```ts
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
    const filePath = path.join(fixtureHome, "sessions/2026/06/08/rollout-卖课-111.jsonl");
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
```

- [ ] **Step 2: Create `lib/server/sqlite.ts`**

```ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function sqliteJsonQuery(dbPath: string, sql: string): Promise<unknown[]> {
  const uri = `file:${dbPath}?mode=ro`;
  const { stdout } = await execFileAsync("sqlite3", ["-readonly", "-json", uri, sql], {
    maxBuffer: 1024 * 1024 * 64,
  });
  if (!stdout.trim()) return [];
  const parsed = JSON.parse(stdout);
  return Array.isArray(parsed) ? parsed : [];
}
```

- [ ] **Step 3: Create `lib/server/adapters/thread-db.ts`**

```ts
import type { RawThreadRecord, SourceWarning } from "@/lib/shared/types";
import { sqliteJsonQuery } from "@/lib/server/sqlite";

type ThreadRow = {
  id?: string;
  rollout_path?: string;
  created_at_ms?: number | null;
  updated_at_ms?: number | null;
  cwd?: string;
  title?: string;
  archived?: number;
  first_user_message?: string;
  preview?: string;
};

export type ThreadDbReadResult = {
  records: RawThreadRecord[];
  warnings: SourceWarning[];
};

export async function readThreadDb(dbPath: string): Promise<ThreadDbReadResult> {
  const sql = `
    select id, rollout_path, created_at_ms, updated_at_ms, cwd, title, archived, first_user_message, preview
    from threads
    order by updated_at_ms desc, id desc
  `;
  try {
    const rows = (await sqliteJsonQuery(dbPath, sql)) as ThreadRow[];
    return {
      records: rows.filter((row) => row.id).map((row) => ({
        id: String(row.id),
        rolloutPath: String(row.rollout_path || ""),
        createdAtMs: typeof row.created_at_ms === "number" ? row.created_at_ms : null,
        updatedAtMs: typeof row.updated_at_ms === "number" ? row.updated_at_ms : null,
        cwd: String(row.cwd || ""),
        title: String(row.title || ""),
        archived: row.archived === 1,
        firstUserMessage: String(row.first_user_message || ""),
        preview: String(row.preview || ""),
      })),
      warnings: [],
    };
  } catch (error) {
    return {
      records: [],
      warnings: [{
        source: "sqlite",
        path: dbPath,
        message: error instanceof Error ? error.message : "Unable to query Codex SQLite database",
      }],
    };
  }
}
```

- [ ] **Step 4: Create `lib/server/adapters/session-index.ts`**

```ts
import type { RawSessionIndexRecord, SourceWarning } from "@/lib/shared/types";
import { readJsonlFile } from "@/lib/server/jsonl";

type SessionIndexLine = {
  id?: string;
  thread_name?: string;
  updated_at?: string;
};

export type SessionIndexReadResult = {
  records: RawSessionIndexRecord[];
  warnings: SourceWarning[];
};

export async function readSessionIndex(filePath: string): Promise<SessionIndexReadResult> {
  const result = await readJsonlFile(filePath);
  const records = result.records
    .map((record) => record as SessionIndexLine)
    .filter((record) => typeof record.id === "string")
    .map((record) => ({
      id: String(record.id),
      threadName: String(record.thread_name || ""),
      updatedAt: typeof record.updated_at === "string" ? record.updated_at : null,
    }));
  return { records, warnings: result.warnings };
}
```

- [ ] **Step 5: Create `lib/server/adapters/transcripts.ts`**

```ts
import fs from "node:fs/promises";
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
    let entries: Awaited<ReturnType<typeof fs.readdir>>;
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

export async function readTranscriptTree(dir: string, archived: boolean): Promise<{ records: RawTranscriptRecord[]; warnings: SourceWarning[]; fileCount: number }> {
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
```

- [ ] **Step 6: Run adapter tests**

Run:

```fish
npm run test -- tests/unit/adapters.test.ts
```

Expected:

```text
3 passed
```

- [ ] **Step 7: Commit**

```fish
git add lib/server/sqlite.ts lib/server/adapters tests/unit/adapters.test.ts
git commit -m "feat: read codex session sources"
```

## Task 5: Implement Merge, Tags, Index Cache, And Search

**Files:**
- Create: `lib/server/normalize.ts`
- Create: `lib/server/search-index.ts`
- Create: `tests/unit/normalize.test.ts`
- Create: `tests/unit/search-index.test.ts`

- [ ] **Step 1: Write `tests/unit/normalize.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { mergeSources } from "@/lib/server/normalize";

describe("mergeSources", () => {
  it("merges DB, session_index, and transcript records by thread id", () => {
    const sessions = mergeSources({
      threadRows: [{
        id: "thread-111",
        rolloutPath: "/tmp/rollout-卖课-111.jsonl",
        createdAtMs: 1791187200000,
        updatedAtMs: 1791190800000,
        cwd: "/Users/jingyang/work/flowmote",
        title: "卖课与 Vibe Coding 人设",
        archived: false,
        firstUserMessage: "我们之前讨论卖课的事情吧",
        preview: "卖课 / Vibe Coding persona",
      }],
      indexRows: [{ id: "thread-111", threadName: "卖课与 Vibe Coding 人设", updatedAt: "2026-06-08T03:40:00.000Z" }],
      transcriptRows: [{
        threadId: "thread-111",
        jsonlPath: "/tmp/rollout-卖课-111.jsonl",
        archived: false,
        cwd: "/Users/jingyang/work/flowmote",
        createdAt: "2026-06-08T03:00:00.000Z",
        updatedAt: "2026-06-08T03:02:00.000Z",
        messages: [
          { role: "user", text: "我本机应该有一个回话，讨论卖课的事情吧" },
          { role: "assistant", text: "Vibe Coding 人设和课程定位可以作为关键词。" },
        ],
        parseWarnings: [],
      }],
    });
    expect(sessions).toHaveLength(1);
    expect(sessions[0].threadId).toBe("thread-111");
    expect(sessions[0].tags).toEqual(expect.arrayContaining(["flowmote", "vibe-coding", "卖课"]));
    expect(sessions[0].firstUserMessage).toContain("卖课");
    expect(sessions[0].assistantPreview).toContain("Vibe Coding");
  });
});
```

- [ ] **Step 2: Create `lib/server/normalize.ts`**

```ts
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

  return [...drafts.entries()].map(([key, draft]) => {
    const threadId = draft.thread?.id || draft.index?.id || draft.transcript?.threadId || key;
    const title = firstNonEmpty(draft.thread?.title, draft.index?.threadName, draft.thread?.preview, draft.transcript?.messages.find((message) => message.role === "user")?.text, "Untitled session");
    const cwd = firstNonEmpty(draft.thread?.cwd, draft.transcript?.cwd, "Unknown cwd");
    const archived = Boolean(draft.thread?.archived || draft.transcript?.archived);
    const createdAt = toIso(draft.thread?.createdAtMs) || draft.transcript?.createdAt;
    const updatedAt = toIso(draft.thread?.updatedAtMs) || draft.index?.updatedAt || draft.transcript?.updatedAt || createdAt;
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
      status: archived ? "archived" : "active",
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
  }).sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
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
```

- [ ] **Step 3: Write `tests/unit/search-index.test.ts`**

```ts
import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildIndex, searchSessions } from "@/lib/server/search-index";

const fixtureHome = path.join(process.cwd(), "tests/fixtures/codex-home");

describe("search index", () => {
  it("builds an index and finds sessions by content", async () => {
    const cacheDir = path.join(process.cwd(), ".tmp-tests/codex-session-finder");
    await fs.rm(cacheDir, { recursive: true, force: true });
    const payload = await buildIndex({
      codexHome: fixtureHome,
      stateDb: path.join(fixtureHome, "state_5.sqlite"),
      sessionIndex: path.join(fixtureHome, "session_index.jsonl"),
      sessionsDir: path.join(fixtureHome, "sessions"),
      archivedSessionsDir: path.join(fixtureHome, "archived_sessions"),
      globalState: path.join(fixtureHome, ".codex-global-state.json"),
      cacheDir,
      cacheFile: path.join(cacheDir, "index.json"),
    }, {
      threadRows: JSON.parse(await fs.readFile(path.join(fixtureHome, "state_5.fixture.json"), "utf8")),
    });
    const results = searchSessions(payload, { query: "卖课", cwd: "", timeBucket: "all", archived: "all" });
    expect(results[0].threadId).toBe("thread-111");
    expect(results[0].matchedSnippets[0]).toContain("卖课");
  });
});
```

- [ ] **Step 4: Create `lib/server/search-index.ts`**

```ts
import fs from "node:fs/promises";
import path from "node:path";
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
    if (payload.version === 1) return payload;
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
      parseFailures: [...threadDb.warnings, ...sessionIndex.warnings, ...transcripts.warnings, ...archivedTranscripts.warnings].length,
    },
    warnings: [...threadDb.warnings, ...sessionIndex.warnings, ...transcripts.warnings, ...archivedTranscripts.warnings],
  };

  const payload: IndexPayload = { version: 1, indexedAt: diagnostics.indexedAt || new Date().toISOString(), diagnostics, sessions };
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
      return { ...rest, matchedSnippets: snippets, score: titleHit + cwdHit + contentHit + recency };
    })
    .sort((a, b) => {
      if (query && b.score !== a.score) return b.score - a.score;
      return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
    });
}
```

- [ ] **Step 5: Run index tests**

Run:

```fish
npm run test -- tests/unit/normalize.test.ts tests/unit/search-index.test.ts
```

Expected:

```text
2 passed
```

- [ ] **Step 6: Commit**

```fish
git add lib/server/normalize.ts lib/server/search-index.ts tests/unit/normalize.test.ts tests/unit/search-index.test.ts
git commit -m "feat: index and search codex sessions"
```

## Task 6: Add API Routes

**Files:**
- Create: `app/api/index/route.ts`
- Create: `app/api/search/route.ts`
- Create: `app/api/sessions/[id]/route.ts`
- Create: `app/api/diagnostics/route.ts`

- [ ] **Step 1: Create `app/api/index/route.ts`**

```ts
import { buildIndex } from "@/lib/server/search-index";
import { resolveCodexPaths } from "@/lib/server/codex-paths";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const payload = await buildIndex(resolveCodexPaths());
  return Response.json(payload);
}
```

- [ ] **Step 2: Create `app/api/search/route.ts`**

```ts
import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { loadOrBuildIndex, searchSessions } from "@/lib/server/search-index";
import type { SearchFilters } from "@/lib/shared/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const filters: SearchFilters = {
    query: url.searchParams.get("q") || "",
    cwd: url.searchParams.get("cwd") || "",
    timeBucket: parseTimeBucket(url.searchParams.get("time")),
    archived: parseArchived(url.searchParams.get("archived")),
  };
  const payload = await loadOrBuildIndex(resolveCodexPaths());
  return Response.json({ results: searchSessions(payload, filters), diagnostics: payload.diagnostics });
}

function parseTimeBucket(value: string | null): SearchFilters["timeBucket"] {
  if (value === "today" || value === "this-week" || value === "this-month" || value === "older") return value;
  return "all";
}

function parseArchived(value: string | null): SearchFilters["archived"] {
  if (value === "active" || value === "archived") return value;
  return "all";
}
```

- [ ] **Step 3: Create `app/api/sessions/[id]/route.ts`**

```ts
import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { loadOrBuildIndex } from "@/lib/server/search-index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const payload = await loadOrBuildIndex(resolveCodexPaths());
  const session = payload.sessions.find((candidate) => candidate.threadId === decodeURIComponent(id)) || null;
  return Response.json({ session, diagnostics: payload.diagnostics });
}
```

- [ ] **Step 4: Create `app/api/diagnostics/route.ts`**

```ts
import { resolveCodexPaths } from "@/lib/server/codex-paths";
import { loadOrBuildIndex } from "@/lib/server/search-index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await loadOrBuildIndex(resolveCodexPaths());
  return Response.json(payload.diagnostics);
}
```

- [ ] **Step 5: Verify API compile**

Run:

```fish
npm run build
```

Expected:

```text
Compiled successfully
```

- [ ] **Step 6: Commit**

```fish
git add app/api
git commit -m "feat: expose session finder api"
```

## Task 7: Build The Localhost UI

**Files:**
- Create: `app/page.tsx`
- Create: `components/SearchShell.tsx`
- Create: `components/FilterSidebar.tsx`
- Create: `components/ResultList.tsx`
- Create: `components/SessionDetail.tsx`
- Create: `components/DiagnosticsStrip.tsx`
- Create: `components/EmptyState.tsx`

- [ ] **Step 1: Create `app/page.tsx`**

```tsx
import SearchShell from "@/components/SearchShell";

export default function Home() {
  return <SearchShell />;
}
```

- [ ] **Step 2: Create `components/EmptyState.tsx`**

```tsx
export default function EmptyState({ kind }: { kind: "no-data" | "no-results" | "warning" }) {
  const copy = {
    "no-data": "No local Codex sessions were indexed.",
    "no-results": "No sessions match the current query and filters.",
    warning: "Some local data sources failed to load. Results may be incomplete.",
  }[kind];
  return <div className="empty">{copy}</div>;
}
```

- [ ] **Step 3: Create `components/DiagnosticsStrip.tsx`**

```tsx
import { RefreshCw } from "lucide-react";
import type { Diagnostics } from "@/lib/shared/types";

export default function DiagnosticsStrip({ diagnostics, onRefresh, refreshing }: { diagnostics: Diagnostics | null; onRefresh: () => void; refreshing: boolean }) {
  if (!diagnostics) return null;
  const counts = diagnostics.counts;
  return (
    <div className="meta-row" aria-label="Diagnostics">
      <span>DB {counts.dbThreads}</span>
      <span>Index {counts.sessionIndexRecords}</span>
      <span>JSONL {counts.transcriptFiles}</span>
      <span>Archived {counts.archivedTranscriptFiles}</span>
      <span>Merged {counts.mergedSessions}</span>
      <button className="icon-button" onClick={onRefresh} disabled={refreshing} title="Refresh index" aria-label="Refresh index">
        <RefreshCw size={16} />
      </button>
    </div>
  );
}
```

- [ ] **Step 4: Create `components/FilterSidebar.tsx`**

```tsx
import type { SearchFilters, SessionSearchResult } from "@/lib/shared/types";

export default function FilterSidebar({ filters, results, onChange }: { filters: SearchFilters; results: SessionSearchResult[]; onChange: (next: SearchFilters) => void }) {
  const cwds = [...new Set(results.map((result) => result.cwd).filter(Boolean))].sort();
  return (
    <aside className="sidebar">
      <p className="section-title">Project</p>
      <select className="search-input" value={filters.cwd} onChange={(event) => onChange({ ...filters, cwd: event.target.value })}>
        <option value="">All projects</option>
        {cwds.map((cwd) => <option key={cwd} value={cwd}>{cwd}</option>)}
      </select>

      <p className="section-title" style={{ marginTop: 18 }}>Time</p>
      <select className="search-input" value={filters.timeBucket} onChange={(event) => onChange({ ...filters, timeBucket: event.target.value as SearchFilters["timeBucket"] })}>
        <option value="all">All time</option>
        <option value="today">Today</option>
        <option value="this-week">This week</option>
        <option value="this-month">This month</option>
        <option value="older">Older</option>
      </select>

      <p className="section-title" style={{ marginTop: 18 }}>Status</p>
      <select className="search-input" value={filters.archived} onChange={(event) => onChange({ ...filters, archived: event.target.value as SearchFilters["archived"] })}>
        <option value="all">All sessions</option>
        <option value="active">Active</option>
        <option value="archived">Archived</option>
      </select>
    </aside>
  );
}
```

- [ ] **Step 5: Create `components/ResultList.tsx`**

```tsx
import type { SessionSearchResult } from "@/lib/shared/types";
import { formatShortDate } from "@/lib/shared/time";
import EmptyState from "@/components/EmptyState";

export default function ResultList({ results, selectedId, onSelect, hasWarnings }: { results: SessionSearchResult[]; selectedId: string | null; onSelect: (id: string) => void; hasWarnings: boolean }) {
  if (results.length === 0) return <EmptyState kind={hasWarnings ? "warning" : "no-results"} />;
  return (
    <main className="results" aria-label="Search results">
      {results.map((result) => (
        <button className="result-card" data-selected={result.threadId === selectedId} key={result.threadId} onClick={() => onSelect(result.threadId)}>
          <strong>{result.title}</strong>
          <span>{result.firstUserMessage || result.assistantPreview}</span>
          <span className="meta-row">
            <span>{formatShortDate(result.updatedAt)}</span>
            <span>{result.archived ? "Archived" : "Active"}</span>
            <span>{result.cwd}</span>
          </span>
          <span className="meta-row">{result.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</span>
          {result.matchedSnippets.map((snippet) => <span key={snippet}>{snippet}</span>)}
        </button>
      ))}
    </main>
  );
}
```

- [ ] **Step 6: Create `components/SessionDetail.tsx`**

```tsx
import { Copy } from "lucide-react";
import type { SessionDocument } from "@/lib/shared/types";
import { formatShortDate } from "@/lib/shared/time";
import EmptyState from "@/components/EmptyState";

export default function SessionDetail({ session }: { session: SessionDocument | null }) {
  if (!session) return <div className="detail"><EmptyState kind="no-results" /></div>;
  async function copy(value: string | null) {
    if (!value) return;
    await navigator.clipboard.writeText(value);
  }
  return (
    <section className="detail" aria-label="Session detail">
      <div className="detail-inner">
        <div>
          <h1>{session.title}</h1>
          <div className="meta-row">
            <span>{formatShortDate(session.updatedAt)}</span>
            <span>{session.archived ? "Archived" : "Active"}</span>
            <span>{session.sourceNames.join(", ")}</span>
          </div>
        </div>
        <div className="copy-row">
          <button className="text-button" onClick={() => copy(session.threadId)}><Copy size={14} /> Thread id</button>
          <button className="text-button" onClick={() => copy(session.cwd)}><Copy size={14} /> Cwd</button>
          <button className="text-button" onClick={() => copy(session.jsonlPath)}><Copy size={14} /> JSONL</button>
          <button className="text-button" onClick={() => copy(session.title)}><Copy size={14} /> Title</button>
        </div>
        <pre>{JSON.stringify({ threadId: session.threadId, cwd: session.cwd, jsonlPath: session.jsonlPath, createdAt: session.createdAt, updatedAt: session.updatedAt }, null, 2)}</pre>
        <section>
          <p className="section-title">Opening messages</p>
          <pre>{session.messages.slice(0, 4).map((message) => `${message.role}: ${message.text}`).join("\n\n")}</pre>
        </section>
        <section>
          <p className="section-title">Latest messages</p>
          <pre>{session.messages.slice(-4).map((message) => `${message.role}: ${message.text}`).join("\n\n")}</pre>
        </section>
      </div>
    </section>
  );
}
```

- [ ] **Step 7: Create `components/SearchShell.tsx`**

```tsx
"use client";

import { useEffect, useState, useTransition } from "react";
import type { Diagnostics, SearchFilters, SearchResponse, SessionDetailResponse, SessionDocument, SessionSearchResult } from "@/lib/shared/types";
import DiagnosticsStrip from "@/components/DiagnosticsStrip";
import FilterSidebar from "@/components/FilterSidebar";
import ResultList from "@/components/ResultList";
import SessionDetail from "@/components/SessionDetail";

const initialFilters: SearchFilters = { query: "", cwd: "", timeBucket: "all", archived: "all" };

export default function SearchShell() {
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [results, setResults] = useState<SessionSearchResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<SessionDocument | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.query) params.set("q", filters.query);
    if (filters.cwd) params.set("cwd", filters.cwd);
    if (filters.timeBucket !== "all") params.set("time", filters.timeBucket);
    if (filters.archived !== "all") params.set("archived", filters.archived);
    startTransition(async () => {
      const response = await fetch(`/api/search?${params.toString()}`);
      const payload = (await response.json()) as SearchResponse;
      setResults(payload.results);
      setDiagnostics(payload.diagnostics);
      setSelectedId((current) => current || payload.results[0]?.threadId || null);
    });
  }, [filters]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedSession(null);
      return;
    }
    startTransition(async () => {
      const response = await fetch(`/api/sessions/${encodeURIComponent(selectedId)}`);
      const payload = (await response.json()) as SessionDetailResponse;
      setSelectedSession(payload.session);
      setDiagnostics(payload.diagnostics);
    });
  }, [selectedId]);

  async function refreshIndex() {
    await fetch("/api/index", { method: "POST" });
    setFilters((current) => ({ ...current }));
  }

  return (
    <div className="app-frame">
      <header className="topbar">
        <input
          className="search-input"
          value={filters.query}
          onChange={(event) => setFilters({ ...filters, query: event.target.value })}
          aria-label="Search sessions"
          title="Search title, cwd, messages, file paths, commands"
        />
        <DiagnosticsStrip diagnostics={diagnostics} onRefresh={refreshIndex} refreshing={isPending} />
      </header>
      {diagnostics?.warnings.length ? <div className="warning">{diagnostics.warnings.length} source warnings. Results may be incomplete.</div> : null}
      <div className="main-grid">
        <FilterSidebar filters={filters} results={results} onChange={setFilters} />
        <ResultList results={results} selectedId={selectedId} onSelect={setSelectedId} hasWarnings={Boolean(diagnostics?.warnings.length)} />
        <SessionDetail session={selectedSession} />
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Run UI build**

Run:

```fish
npm run build
```

Expected:

```text
Compiled successfully
```

- [ ] **Step 9: Commit**

```fish
git add app/page.tsx components
git commit -m "feat: build session finder ui"
```

## Task 8: Add CLI Launcher

**Files:**
- Create: `bin/codex-session-finder.js`

- [ ] **Step 1: Create `bin/codex-session-finder.js`**

```js
#!/usr/bin/env node
const { spawn } = require("node:child_process");
const net = require("node:net");
const path = require("node:path");

const host = "127.0.0.1";
const preferredPort = Number(process.env.CODEX_SESSION_FINDER_PORT || 32117);

function isFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => server.close(() => resolve(true)));
    server.listen(port, host);
  });
}

async function pickPort(start) {
  for (let port = start; port < start + 50; port += 1) {
    if (await isFree(port)) return port;
  }
  throw new Error(`No available port between ${start} and ${start + 49}`);
}

async function main() {
  const port = await pickPort(preferredPort);
  const root = path.resolve(__dirname, "..");
  const nextBin = path.join(root, "node_modules", ".bin", "next");
  const child = spawn(nextBin, ["dev", "-H", host, "-p", String(port)], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  console.log(`Codex Session Finder: http://${host}:${port}`);
  child.on("exit", (code) => process.exit(code || 0));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
```

- [ ] **Step 2: Mark launcher executable**

Run:

```fish
chmod +x bin/codex-session-finder.js
```

Expected:

```text
no output
```

- [ ] **Step 3: Verify launcher starts**

Run:

```fish
./bin/codex-session-finder.js
```

Expected:

```text
Codex Session Finder: http://127.0.0.1:32117
```

Stop it with `Ctrl-C`.

- [ ] **Step 4: Commit**

```fish
git add bin/codex-session-finder.js package.json
git commit -m "feat: add localhost cli launcher"
```

## Task 9: Add Browser Verification

**Files:**
- Create: `tests/e2e/finder.spec.ts`
- Create: `docs/verification.md`

- [ ] **Step 1: Create `tests/e2e/finder.spec.ts`**

```ts
import { expect, test } from "@playwright/test";

test("renders the search-first shell", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByLabel("Search sessions")).toBeVisible();
  await expect(page.getByLabel("Diagnostics")).toBeVisible();
  await expect(page.getByLabel("Search results")).toBeVisible();
  await expect(page.getByLabel("Session detail")).toBeVisible();
});

test("search input accepts known acceptance sample", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Search sessions").fill("卖课");
  await expect(page.getByLabel("Search sessions")).toHaveValue("卖课");
});
```

- [ ] **Step 2: Create `docs/verification.md`**

```md
# Verification

## Automated

```fish
npm run test
npm run build
npm run test:e2e
```

## Manual Acceptance Samples

Run:

```fish
npm run dev
```

Open:

```text
http://127.0.0.1:32117
```

Verify these searches:

- `卖课`
- `Vibe Coding`
- `Codex UI`
- `sidebar`
- `Flowmote`
- `Brain`
- `Sealos`

For each sample:

- A rough theme query can find at least one relevant session.
- A project or cwd filter can narrow the result set.
- The detail preview shows metadata, opening messages, latest messages, and source names.
- Copy buttons are available for thread id, cwd, JSONL path, and title.

## Safety Checks

- The app binds to `127.0.0.1`.
- Normal usage does not write to `~/.codex`.
- Cache writes go under `~/Library/Application Support/codex-session-finder/index.json`.
- Diagnostics show DB, session index, active JSONL, archived JSONL, merged sessions, parse failures, and indexed time.
```

- [ ] **Step 3: Run browser verification**

Run:

```fish
npm run test:e2e
```

Expected:

```text
2 passed
```

- [ ] **Step 4: Commit**

```fish
git add tests/e2e/finder.spec.ts docs/verification.md
git commit -m "test: verify session finder browser shell"
```

## Task 10: Final Validation And Release Readiness

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Add final README usage**

Add this section to `README.md`:

```md
## Usage

```fish
npm install
npm run build
npm run start
```

For local development:

```fish
npm run dev
```

For the CLI launcher:

```fish
./bin/codex-session-finder.js
```

The app is read-only against Codex data and binds to `127.0.0.1` by default.
```

- [ ] **Step 2: Run full check**

Run:

```fish
npm run check
```

Expected:

```text
Tests pass
Compiled successfully
```

Run:

```fish
npm run test:e2e
```

Expected:

```text
2 passed
```

- [ ] **Step 3: Manual safety audit**

Run:

```fish
rg -n "writeFile|appendFile|rm\\(|unlink|rename|sqlite3" lib app bin
```

Expected findings:

```text
lib/server/search-index.ts: cache writes only to paths.cacheFile
lib/server/sqlite.ts: sqlite3 invoked with -readonly and mode=ro
```

No result should write to `~/.codex`.

- [ ] **Step 4: Manual acceptance**

Run:

```fish
npm run dev
```

Open `http://127.0.0.1:32117` and verify:

- Search `卖课` returns a relevant session if it exists locally.
- Search `Codex UI` returns discussion of Codex UI or open-source alternatives if it exists locally.
- Search `sidebar` returns session visibility discussions if they exist locally.
- Filter by `flowmote`, `brain`, `sealos`, or `toolrelay` cwd when present.
- Detail panel shows metadata, opening messages, latest messages, source names, and copy actions.
- Diagnostics counts are visible and warnings are shown when any source fails.

- [ ] **Step 5: Commit**

```fish
git add README.md docs/verification.md
git commit -m "docs: document session finder usage and verification"
```

## Rollback

This v1 does not write to Codex local data. To roll back a local run:

```fish
pkill -f codex-session-finder
rm -f "$HOME/Library/Application Support/codex-session-finder/index.json"
```

Do not delete or edit `~/.codex` as part of rollback.

## Self-Review

Spec coverage:

- PRD launch requirement is covered by Task 8.
- Read-only Codex data access is covered by Tasks 3, 4, 5, and 10.
- Search index fields are covered by Tasks 2 and 5.
- Browse, filters, result list, detail preview, and copy actions are covered by Task 7.
- Diagnostics are covered by Tasks 5, 6, 7, and 9.
- Safety and no-network/no-telemetry constraints are covered by Tasks 8 and 10.
- Manual acceptance samples are covered by Task 9 and Task 10.

Placeholder scan:

- This plan does not use deferred implementation markers.
- Every task lists exact files and commands.
- Every code-changing step includes concrete code.

Type consistency:

- API routes return `SearchResponse`, `SessionDetailResponse`, or `Diagnostics` from `lib/shared/types.ts`.
- UI components consume `SearchFilters`, `SessionSearchResult`, `SessionDocument`, and `Diagnostics` from `lib/shared/types.ts`.
- Server index code stores `IndexPayload` version `1`.
