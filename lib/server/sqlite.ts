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

export async function sqliteExec(dbPath: string, sql: string, options: { readonly?: boolean } = {}): Promise<void> {
  const args = options.readonly ? ["-readonly", `file:${dbPath}?mode=ro`, sql] : [dbPath, sql];
  await execFileAsync("sqlite3", args, {
    maxBuffer: 1024 * 1024 * 8,
  });
}
