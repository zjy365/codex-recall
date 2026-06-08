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
- Tests can isolate cache with `CODEX_SESSION_FINDER_CACHE_DIR`.
- Diagnostics show DB, session index, active JSONL, archived JSONL, merged sessions, parse failures, and indexed time.
