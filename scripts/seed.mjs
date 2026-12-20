#!/usr/bin/env node
/** Seed the demo experience via the backend API (backend must be running). */
const API_BASE = process.env.API_BASE || "http://localhost:3000";

let lastError = null;
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const res = await fetch(`${API_BASE}/api/demo/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(60000),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.ok) {
      console.log("Demo seeded:", JSON.stringify(json.data, null, 2));
      process.exit(0);
    }
    lastError = JSON.stringify(json);
  } catch (err) {
    lastError = err instanceof Error ? err.message : String(err);
  }
  if (attempt < 3) await new Promise((r) => setTimeout(r, 3000));
}
console.error("Seed failed after 3 attempts:", lastError);
process.exit(1);
