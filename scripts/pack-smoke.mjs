#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || root,
    env: { ...process.env, ...options.env },
    encoding: "utf8",
    stdio: options.stdio || "pipe",
  });
  if (result.status !== 0) {
    process.stderr.write(result.stdout || "");
    process.stderr.write(result.stderr || "");
    throw new Error(`${command} ${args.join(" ")} failed`);
  }
  return result.stdout.trim();
}

function waitForUrl(url, timeoutMs = 20_000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      fetch(url)
        .then((response) => {
          if (response.ok) resolve();
          else throw new Error(`HTTP ${response.status}`);
        })
        .catch((error) => {
          if (Date.now() - started > timeoutMs) reject(error);
          else setTimeout(attempt, 250);
        });
    };
    attempt();
  });
}

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.once("listening", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("Unable to resolve free port"));
        return;
      }
      server.close(() => resolve(address.port));
    });
    server.listen(0, "127.0.0.1");
  });
}

async function main() {
  let packedFilename;
  let tmp;
  let child;
  const packOutput = run("npm", ["pack", "--json"]);
  const [packed] = JSON.parse(packOutput);
  if (!packed?.filename) throw new Error("npm pack did not return a tarball filename");
  packedFilename = packed.filename;

  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "codex-recall-pack-"));
  const cacheDir = path.join(tmp, "cache");
  const codexHome = path.join(root, "tests", "fixtures", "codex-home");
  const port = await findFreePort();

  run("npm", ["init", "-y"], { cwd: tmp });
  run("npm", ["install", path.join(root, packed.filename)], { cwd: tmp });

  const binPath = path.join(tmp, "node_modules", ".bin", "codex-recall");
  child = spawn(binPath, [], {
    cwd: tmp,
    env: {
      ...process.env,
      CODEX_HOME: codexHome,
      CODEX_RECALL_PORT: String(port),
      CODEX_RECALL_CACHE_DIR: cacheDir,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let output = "";
  child.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  await waitForUrl(`http://127.0.0.1:${port}`, 30_000).catch((error) => {
    child.kill("SIGTERM");
    throw new Error(`Packed CLI did not become reachable: ${error.message}\n\nCLI output:\n${output}`);
  });
  child.kill("SIGTERM");

  if (!output.includes(`http://127.0.0.1:${port}`)) {
    throw new Error("CLI did not print the expected localhost URL");
  }

  fs.rmSync(path.join(root, packedFilename), { force: true });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`Packed CLI smoke passed on http://127.0.0.1:${port}`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
