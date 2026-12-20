#!/usr/bin/env node
/**
 * One-command local development:
 *   1. DynamoDB Local (Docker)  -> scripts/dev-services.sh
 *   2. Tables                   -> scripts/db-setup.mjs
 *   3. SAM local API (port 3000)-> `sam local start-api`
 *   4. Demo seed                -> POST /api/demo/reset
 *   5. Next.js dev (port 3001)  -> `next dev -p 3001`
 * Ctrl+C stops the backend and frontend (DynamoDB Local container keeps running;
 * stop it with `docker rm -f warmshift-ddb-local`).
 */
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileP = promisify(execFile);
const API_BASE = process.env.API_BASE || "http://localhost:3000";
const WEB_PORT = process.env.WEB_PORT || "3001";

const env = {
  ...process.env,
  // Required on this machine: SAM/docker-py does not pick up the Docker
  // Desktop context socket automatically.
  DOCKER_HOST: process.env.DOCKER_HOST || `unix://${process.env.HOME}/.docker/run/docker.sock`,
  NEXT_PUBLIC_API_BASE: process.env.NEXT_PUBLIC_API_BASE || API_BASE,
  // Keep SAM/Lambda containers in the same region the local tables were
  // created in (DynamoDB Local partitions databases by region by default).
  AWS_REGION: process.env.AWS_REGION || "ap-south-1",
  AWS_DEFAULT_REGION: process.env.AWS_DEFAULT_REGION || "ap-south-1",
  AWS_EC2_METADATA_DISABLED: "true",
};

function run(cmd, args, opts = {}) {
  return execFileP(cmd, args, { env, cwd: process.cwd(), ...opts });
}

function spawnChild(cmd, args, name) {
  const child = spawn(cmd, args, { env, cwd: process.cwd(), stdio: "inherit" });
  child.on("exit", (code) => {
    if (code !== null && code !== 0) console.error(`[${name}] exited with code ${code}`);
  });
  return child;
}

async function waitForHealth() {
  // Generous: the first Lambda invocation builds/pulls the runtime image.
  for (let i = 0; i < 120; i++) {
    try {
      const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(15000) });
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error("Backend did not become healthy in time");
}

const children = [];
let shuttingDown = false;
async function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const c of children) {
    try { c.kill("SIGINT"); } catch {}
  }
  process.exit(code);
}
process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

try {
  console.log("== WarmShift local dev ==");
  await run("bash", ["scripts/dev-services.sh"]);
  await run("node", ["scripts/db-setup.mjs"]);

  // Always use the source template (not a stale .aws-sam/build if present).
  children.push(
    spawnChild(
      "sam",
      ["local", "start-api", "--port", "3000", "--template", "infrastructure/template.yaml"],
      "backend"
    )
  );
  await waitForHealth();
  console.log(`Backend healthy at ${API_BASE}`);

  await run("node", ["scripts/seed.mjs"]);
  console.log("Demo seeded (Demo Rider, Jaipur, tomorrow 04:30-10:00).");

  children.push(spawnChild("pnpm", ["exec", "next", "dev", "-p", WEB_PORT], "web"));
  console.log(`\nFrontend: http://localhost:${WEB_PORT}`);
  console.log(`Backend:  ${API_BASE}  (GET /health)`);
  console.log("Press Ctrl+C to stop.\n");

  await new Promise(() => {}); // run until interrupted
} catch (err) {
  console.error(err);
  await shutdown(1);
}
