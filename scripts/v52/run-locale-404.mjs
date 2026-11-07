#!/usr/bin/env node
/**
 * Raw 404 gate with a cleanup trap that stops only the server this process
 * started. Exit, failure, and signals all take that path. Other PIDs are left
 * alone: there is no pkill.
 */
import path from "node:path";
import { spawn } from "node:child_process";
import { repoRoot } from "./cp1-lib.mjs";
import { spawnGroup } from "./server-group.mjs";

const port = process.env.PORT || "3100";
const nextBin = path.join(repoRoot, "node_modules/next/dist/bin/next");
const group = spawnGroup(process.execPath, [nextBin, "start", "-p", port], {
  cwd: repoRoot,
  stdio: ["ignore", "inherit", "inherit"],
});

let finished = false;
const cleanup = () => {
  if (finished) return;
  finished = true;
  group.stop();
};
process.on("exit", cleanup);
process.on("SIGINT", () => {
  cleanup();
  process.exit(130);
});
process.on("SIGTERM", () => {
  cleanup();
  process.exit(143);
});
process.on("uncaughtException", (error) => {
  console.error(error);
  cleanup();
  process.exit(1);
});

const base = `http://127.0.0.1:${port}`;
let up = false;
for (let i = 0; i < 90; i += 1) {
  try {
    const response = await fetch(`${base}/en`);
    if (response.status < 500) {
      up = true;
      break;
    }
  } catch {
    /* not up yet */
  }
  await new Promise((resolve) => setTimeout(resolve, 1000));
}
if (!up) {
  console.error("locale 404 server did not start");
  cleanup();
  process.exit(2);
}

const assert = spawn(process.execPath, [path.join(repoRoot, "scripts/v52/assert-known-baseline.mjs"), "--part=404", ...(process.argv.slice(2))], {
  cwd: repoRoot,
  env: { ...process.env, BASE_URL: base },
  stdio: "inherit",
});
const code = await new Promise((resolve) => assert.on("exit", (status) => resolve(status ?? 1)));
cleanup();
await new Promise((resolve) => group.child.on("exit", resolve));
process.exit(code);
