#!/usr/bin/env node
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");

const host = "127.0.0.1";
const preferredPort = Number(process.env.CODEX_RECALL_PORT || process.env.CODEX_SESSION_FINDER_PORT || 32117);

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
  const nextBin = require.resolve("next/dist/bin/next", { paths: [root, process.cwd()] });
  const buildId = path.join(root, ".next", "BUILD_ID");

  if (!fs.existsSync(buildId)) {
    throw new Error("Codex Recall is missing its production build. Run `npm run build` in the package before using the CLI.");
  }

  const child = spawn(process.execPath, [nextBin, "start", "-H", host, "-p", String(port)], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  console.log(`Codex Recall: http://${host}:${port}`);
  child.on("error", (error) => {
    console.error(error.message);
    process.exit(1);
  });
  child.on("exit", (code) => process.exit(code || 0));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
