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
  const cacheDir = env.CODEX_RECALL_CACHE_DIR || env.CODEX_SESSION_FINDER_CACHE_DIR || path.join(home, "Library", "Application Support", "codex-recall");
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
