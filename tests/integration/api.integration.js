"use strict";
/**
 * Integration test against the LOCAL SAM API + DynamoDB Local + live Open-Meteo.
 * Prerequisites: `pnpm dev:services && pnpm db:setup`, backend on API_BASE.
 * Run: pnpm test:integration
 */
const assert = require("node:assert/strict");

const API = process.env.API_BASE || "http://localhost:3000";
const WORKER = `integration-worker-${Date.now()}`;

async function call(method, path, body, expectStatus) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (expectStatus && res.status !== expectStatus) {
    throw new Error(`${method} ${path} -> ${res.status} (expected ${expectStatus}): ${JSON.stringify(json)}`);
  }
  return { status: res.status, json };
}

function kolkataTomorrow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const d = new Date(Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")) + 1));
  const ymd = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
  return ymd;
}

(async () => {
  const health = await call("GET", "/health", undefined, 200);
  assert.equal(health.json.data.status, "healthy");
  console.log("HEALTH PASS");

  const weather = await call(
    "GET",
    `/api/weather?latitude=26.9124&longitude=75.7873&forecastDays=3`,
    undefined,
    200
  );
  assert.ok(weather.json.data.hourly.length >= 24, "expected live hourly forecast");
  assert.ok(weather.json.data.hourly[0].at.includes("+05:30"), "hour instants carry Kolkata offset");
  console.log("WEATHER PASS (live Open-Meteo)");

  const geo = await call("GET", `/api/geocode?q=Jaipur`, undefined, 200);
  assert.ok(geo.json.data.results.some((r) => r.name === "Jaipur"));
  console.log("GEOCODE PASS");

  const ymd = kolkataTomorrow();
  const created = await call(
    "POST",
    "/api/shifts",
    {
      workerId: WORKER,
      workerName: "Integration Tester",
      location: { name: "Jaipur", admin1: "Rajasthan", country: "India", latitude: 26.9124, longitude: 75.7873 },
      occupation: "Delivery rider",
      startAt: `${ymd}T04:30:00+05:30`,
      endAt: `${ymd}T10:00:00+05:30`,
      buddyName: "Priya",
      checkinIntervalMinutes: 90,
    },
    201
  );
  const shift = created.json.data;
  assert.ok(shift.plan.hourly.length >= 5, `plan hours: ${shift.plan.hourly.length}`);
  assert.ok(["Low", "Watch", "Elevated", "High"].includes(shift.plan.overallBand));
  assert.ok(shift.plan.coldestHour.at, "coldest hour identified");
  assert.ok(shift.plan.checklist.length >= 2, "checklist generated");
  console.log(`SHIFT CREATE + PLAN PASS (band=${shift.plan.overallBand}, score=${shift.plan.overallScore})`);

  // Invalid input is rejected with 400
  const bad = await call("POST", "/api/shifts", { workerId: WORKER, startAt: "x" }, 400);
  assert.equal(bad.json.ok, false);
  console.log("VALIDATION PASS");

  const fetched = await call("GET", `/api/shifts/${shift.shiftId}?workerId=${WORKER}`, undefined, 200);
  assert.equal(fetched.json.data.shiftId, shift.shiftId);
  console.log("SHIFT GET PASS");

  const plan = await call("GET", `/api/shifts/${shift.shiftId}/plan?workerId=${WORKER}`, undefined, 200);
  assert.ok(plan.json.data.plan.generatedAt);
  console.log("PLAN REGENERATE PASS");

  const started = await call("POST", `/api/shifts/${shift.shiftId}/start`, { workerId: WORKER }, 200);
  assert.equal(started.json.data.status, "Active");
  console.log("SHIFT START PASS");

  const list = await call("GET", `/api/shifts/${shift.shiftId}/checkins?workerId=${WORKER}`, undefined, 200);
  assert.equal(list.json.data.checkins.length, 3); // 06:00, 07:30, 09:00
  const first = list.json.data.checkins[0];
  console.log("CHECKINS GENERATED PASS");

  const completed = await call("POST", `/api/checkins/${first.checkInId}/complete`, { workerId: WORKER }, 200);
  assert.equal(completed.json.data.status, "Completed");
  assert.ok(completed.json.data.completedAt);
  console.log("CHECKIN COMPLETE PASS");

  // Double completion is a conflict
  await call("POST", `/api/checkins/${first.checkInId}/complete`, { workerId: WORKER }, 409);
  console.log("CHECKIN DOUBLE-COMPLETE GUARD PASS");

  // Deterministic overdue: a check-in due 2h ago, then process-due escalates it
  const overdueCreated = await call(
    "POST",
    `/api/shifts/${shift.shiftId}/checkins`,
    { workerId: WORKER, dueInMinutes: -120 },
    201
  );
  const overdueId = overdueCreated.json.data.checkInId;
  const processed = await call("POST", "/api/checkins/process-due", { workerId: WORKER }, 200);
  assert.ok(processed.json.data.escalated.includes(overdueId), "overdue check-in escalated");
  assert.equal(processed.json.data.notificationsCreated, 1);
  console.log("OVERDUE PROCESSING PASS");

  const afterList = await call("GET", `/api/shifts/${shift.shiftId}/checkins?workerId=${WORKER}`, undefined, 200);
  const overdueNow = afterList.json.data.checkins.find((c) => c.checkInId === overdueId);
  assert.equal(overdueNow.status, "Overdue");
  assert.ok(overdueNow.escalatedAt);
  console.log("OVERDUE STATE + AUDIT TIMESTAMP PASS");

  // Re-processing must NOT duplicate the notification
  await call("POST", "/api/checkins/process-due", { workerId: WORKER }, 200);
  const notifs = await call("GET", `/api/notifications?workerId=${WORKER}`, undefined, 200);
  const forOverdue = notifs.json.data.notifications.filter((n) => n.checkInId === overdueId);
  assert.equal(forOverdue.length, 1, "exactly one escalation notification");
  console.log("NOTIFICATION DEDUPE PASS");

  // Demo reset/reseed reproduces the canonical experience
  const reset = await call("POST", "/api/demo/reset", { workerId: WORKER }, 200);
  assert.ok(reset.json.data.shiftId);
  assert.equal(reset.json.data.notificationsCreated, 1);
  console.log("DEMO RESET PASS");

  console.log("\nALL INTEGRATION TESTS PASS");
})().catch((err) => {
  console.error("INTEGRATION TEST FAILED:", err.message);
  process.exit(1);
});
