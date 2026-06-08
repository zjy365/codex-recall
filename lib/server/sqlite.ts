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
