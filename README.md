# Codex Session Finder

Localhost-only Codex history browser for finding old local Codex sessions that the Codex App sidebar does not surface well.

## Documents

- [Chinese design notes](docs/codex-session-finder-design.zh.md)
- [English design notes](docs/codex-session-finder-design.md)
- [Chinese PRD](docs/codex-session-finder-prd.zh.md)
- [Implementation plan](docs/superpowers/plans/2026-06-08-codex-session-finder.md)

## Current Decision

Build this as a lightweight localhost web UI, not as a TUI, skill-only workflow, Codex plugin, mobile app, or remote bridge.

The v1 should be read-only against local Codex state and focus on one job: make forgotten sessions discoverable by project, time, title, message content, file paths, commands, and thread metadata.

## Development

```fish
npm install
npm run dev
```

The dev server binds to `127.0.0.1:32117`.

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

## Implementation Plan

- [Superpowers implementation plan](docs/superpowers/plans/2026-06-08-codex-session-finder.md)

## Next Documents

1. Execute the implementation plan.
2. Run verification before treating the MVP as complete.
