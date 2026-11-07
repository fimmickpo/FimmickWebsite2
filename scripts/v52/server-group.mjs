/**
 * Start a process in its own session so a cleanup trap can signal that
 * process group and no other PID. Used by the raw 404 step.
 */
import { spawn } from "node:child_process";

export function spawnGroup(command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: options.cwd,
    env: options.env,
    detached: true,
    stdio: options.stdio ?? "inherit",
  });
  let stopped = false;
  const stop = (signal = "SIGTERM") => {
    if (stopped || !child.pid) return;
    stopped = true;
    try {
      process.kill(-child.pid, signal);
    } catch {
      try {
        child.kill(signal);
      } catch {
        /* already gone */
      }
    }
  };
  return { child, stop };
}
