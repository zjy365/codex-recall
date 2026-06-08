# Codex Session Finder Design Notes

Date: 2026-06-08

## Decision

Build a localhost-only Codex Session Finder.

This is worth doing because Codex Desktop currently has a real history discovery gap: the sidebar and built-in search can omit older local sessions even when the underlying thread data still exists on disk. The product should not compete with Codex App. It should restore discoverability for local history.

## Problem

Codex App is increasingly used as a durable work log: debugging history, implementation decisions, research results, product planning, and old thread IDs all live in sessions. The current Desktop sidebar/search model is too recent-window-oriented for that use.

The specific user problem is not only "find one old chat." It is:

- I may not remember the title.
- I may not remember the exact keyword.
- I may only remember the project, rough period, or topic.
- I need to browse old work until recognition kicks in.

That means a chat-based query helper or TUI-only tool is not enough. The primary experience must be visual browsing plus search.

## Evidence

Public evidence from `openai/codex`:

- `#25761`: Codex Desktop left sidebar only shows about 50 conversations, making older project chats disappear.
- `#23825`: Project sidebar groups only show threads from the first recent page; app-server pagination can return more threads.
- `#26634`: Project sidebar and search omit older `notLoaded` local project threads even though known thread IDs remain readable.
- `#16672`: Feature request for global search across thread titles and conversation content.

Third-party evidence:

- `nClear/codex-wake` exists as an unofficial macOS app for browsing, searching, waking, moving, and backing up local Codex chats.
- Codex Wake reads `~/.codex/state_5.sqlite`, `~/.codex/session_index.jsonl`, and `~/.codex/sessions/**/*.jsonl`.

Local evidence from this machine:

- `state_5.sqlite`: 763 total threads, 716 active threads, 131 distinct cwd values at the time of inspection.
- `~/.codex/sessions`: hundreds of JSONL transcripts.
- Several individual project roots have enough active threads to exceed a small recent-window UI.

## Product Positioning

One-line positioning:

> A local, read-only history browser for finding old Codex work when the Desktop sidebar cannot.

Non-goals:

- Not a Codex replacement.
- Not a mobile Codex client.
- Not a remote-control bridge.
- Not a metadata repair tool in v1.
- Not a backup/restore manager in v1.

## Relationship To Flowmote

Flowmote is useful as product learning, not as the codebase or product shape.

Flowmote's useful lessons:

- Local-first framing: Codex and workspace access stay on the user's Mac.
- Thread/project mental model: projects, sessions, and handoff are first-class.
- Deep-link knowledge: Flowmote already handled `codex://threads/<threadId>` style desktop continuation.
- Security copy: explain clearly what stays local and what the tool can access.

Flowmote should not be reused directly because:

- It is Expo/React Native and optimized for phone/mobile web.
- Its core value was remote phone control, which official mobile Codex now weakens.
- This product is a desktop browser search surface, not a mobile control surface.

## Recommended Shape

Build a standalone localhost Web UI with a small CLI launcher.

Example command:

```fish
codex-session-finder
```

Expected behavior:

- Starts a local server bound to `127.0.0.1`.
- Opens `http://127.0.0.1:<port>`.
- Reads Codex local data in read-only mode.
- Builds or refreshes a local search index.

## Core UX

The first screen should be search-first, not chat-first.

Primary regions:

- Top search box.
- Left project/cwd filter.
- Main result list.
- Right detail preview or full detail panel.

Result cards should show:

- Thread title or generated fallback title.
- Project/cwd.
- Last updated date.
- First user message snippet.
- Matched snippet if query is active.
- Tags/topics.
- Thread id.
- Source path.

Detail view should show:

- Session metadata.
- First few turns.
- Last few turns.
- Matched transcript snippets.
- Copy actions for thread id, cwd, JSONL path, and possible Codex deep link.

## Data Sources

Read-only sources:

- `~/.codex/state_5.sqlite`
- `~/.codex/session_index.jsonl`
- `~/.codex/sessions/**/*.jsonl`
- `~/.codex/archived_sessions/**/*.jsonl`
- `~/.codex-global-state.json` only if needed for sidebar/project hints

The app must tolerate partial drift:

- A DB thread record may exist without a JSONL file.
- A JSONL file may exist without a complete DB row.
- `session_index.jsonl` may be incomplete compared with `sessions/**/*.jsonl`.
- Some threads may be archived or not loaded.

## Indexing

v1 index fields:

- `threadId`
- `title`
- `cwd`
- `status`
- `archived`
- `createdAt`
- `updatedAt`
- `jsonlPath`
- `firstUserMessage`
- `lastUserMessage`
- `assistantPreview`
- `matchedSnippets`
- `tags`

Search should cover:

- Title
- Cwd/project path
- User messages
- Assistant messages
- Tool output summaries where reasonable
- File paths and commands inside transcript content

Tagging should start deterministic:

- Path keywords: `brain`, `sealos`, `toolrelay`, `flowmote`, `codex`, `github`, `xhs`, `wechat`
- Content keywords: `卖课`, `Vibe Coding`, `Codex UI`, `sidebar`, `state_5.sqlite`, `GitHub`, `PR`, `deploy`, `软著`
- Time buckets: today, this week, this month, older

LLM-generated summaries are not required for v1. They can be added later as an optional local/offline enrichment step.

## Architecture

```text
Codex local files
  state_5.sqlite
  session_index.jsonl
  sessions/**/*.jsonl
  archived_sessions/**/*.jsonl
        |
        v
Read-only adapters
        |
        v
Normalizer / merger
        |
        v
Local search index
        |
        v
localhost UI
  search
  filters
  preview
  copy/open actions
```

Suggested implementation stack:

- Next.js or Vite React for localhost UI.
- Node.js backend route handlers or local server code for filesystem/SQLite reads.
- SQLite read-only connection for `state_5.sqlite`.
- A small file-backed cache under the tool's own data directory, not inside `~/.codex`.

## Safety Model

Default safety posture:

- Read-only access to Codex data.
- No network sync.
- No telemetry.
- Bind only to `127.0.0.1`.
- No writes to `~/.codex` in v1.
- Do not expose the server on LAN by default.

Actions that are explicitly out of scope for v1:

- Wake old chats by editing metadata.
- Move threads between projects.
- Trim or branch transcripts.
- Restore backups.
- Delete or archive chats.

These can be future features only after backup/restore and concurrency rules are designed.

## Comparison

### TUI

Good for fast known-query lookup.

Weak for discovery when the user has forgotten the keyword, title, or project. It should be a secondary interface, not v1's main product.

### localhost UI

Best for browsing, recognition, filtering, and previewing. This matches the actual pain.

### Codex plugin or skill

Useful as a later integration, but not sufficient as the main product. A skill still requires the user to remember that they should ask for a search. A plugin does not currently provide a reliable sidebar/search UI extension point for Codex Desktop.

### Codex Wake

Strong proof that the problem is real. It also shows a risk: once the product includes wake/move/trim/restore, it becomes a metadata editor with safety obligations. This project should start narrower and safer.

### pi-web

Good reference for local session browser shape. Do not copy its agent-control scope. This project is a history finder, not a running agent control plane.

## v1 Acceptance Criteria

The first usable version is complete when:

- A single command starts the localhost UI.
- The UI shows more local Codex sessions than Codex Desktop sidebar can comfortably expose.
- Search can find a known old thread by content terms that the Codex App search misses.
- Results show enough context to recognize a session without opening raw JSONL.
- The tool can copy thread id, cwd, JSONL path, and title.
- No local Codex files are modified during normal use.
- The server binds to `127.0.0.1` by default.

## Manual Validation Cases

Use known prior threads as acceptance fixtures:

- Selling/Vibe Coding persona thread.
- Codex App UI open-source alternatives thread.
- Codex sidebar/session visibility diagnosis thread.
- Flowmote-related project threads.
- A recent Brain or Sealos project thread.

Expected result:

- Each can be found by at least one rough topic query and one project/cwd filter.
- Each detail preview shows enough content to confirm it is the right session.

## Risks

Private storage format changes:

- Codex's local storage is not a public stable API.
- Mitigation: isolate adapters and show diagnostics when a source cannot be parsed.

Large transcript volume:

- Full JSONL search may become slow.
- Mitigation: build an index cache and update incrementally by file mtime.

Sensitive local data exposure:

- Transcripts may include private project details.
- Mitigation: localhost-only, no telemetry, no network sync, no LAN binding by default.

False confidence from partial index:

- If one source fails, the UI may look complete when it is not.
- Mitigation: show source counts and warnings, for example DB threads vs JSONL files vs archived files.

## Superpowers Process Next Step

Do not implement directly from this design note.

After this design is accepted, the next Superpowers step is a formal implementation plan via `superpowers:writing-plans`. That plan should split the work into:

1. Data reader and parser.
2. Index schema and search.
3. localhost UI.
4. Safety/diagnostic panel.
5. Verification fixtures and browser checks.

The implementation plan should also decide the initial repo location and package name before any code is created.
