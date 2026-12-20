"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildShiftPlan } = require("../../backend/src/domain/plan");

function hour(timeLocal, apparent, extra = {}) {
  return {
    timeLocal,
    at: `${timeLocal}:00+05:30`,
    temperature: apparent + 2,
    apparentTemperature: apparent,
    humidity: 60,
    windSpeed: 5,
    precipitation: 0,
    weatherCode: 0,
    ...extra,
  };
}

const shift = { startAt: "2026-12-21T04:30:00+05:30", endAt: "2026-12-21T10:00:00+05:30" };
const forecast = {
  fetchedAt: "2026-12-20T00:00:00.000Z",
  timezone: "Asia/Kolkata",
  hourly: [
    hour("2026-12-21T03:00", 9), // before shift -> excluded
    hour("2026-12-21T05:00", 6),
    hour("2026-12-21T06:00", 4), // coldest
    hour("2026-12-21T07:00", 7),
    hour("2026-12-21T08:00", 11, { windSpeed: 25 }),
    hour("2026-12-21T09:00", 15),
    hour("2026-12-21T10:00", 18), // at end (exclusive) -> excluded
  ],
};

test("plan only includes hours overlapping the shift", () => {
  const plan = buildShiftPlan(shift, forecast);
  assert.equal(plan.hourly.length, 5);
  assert.equal(plan.hourly[0].timeLocal, "2026-12-21T05:00");
  assert.equal(plan.hourly[4].timeLocal, "2026-12-21T09:00");
});

test("coldest hour and overnight count are identified", () => {
  const plan = buildShiftPlan(shift, forecast);
  assert.equal(plan.coldestHour.timeLocal, "2026-12-21T06:00");
  assert.equal(plan.coldestHour.apparentTemperature, 4);
  assert.equal(plan.overnightHours, 1); // only 05:00 is <= 05:00 boundary hour (22-05)
});

test("timezone handling: +05:30 instants compare correctly against Z instants", () => {
  const shiftZ = {
    startAt: "2026-12-20T23:00:00.000Z", // == 2026-12-21T04:30+05:30
    endAt: "2026-12-21T04:30:00.000Z", // == 2026-12-21T10:00+05:30
  };
  const plan = buildShiftPlan(shiftZ, forecast);
  assert.equal(plan.hourly.length, 5);
});

test("checklist responds to conditions (cold + wind)", () => {
  const plan = buildShiftPlan(shift, forecast);
  const codes = plan.checklist.map((c) => c.code);
  assert.ok(codes.includes("hand_head_protection")); // apparent 4 <= 8
  assert.ok(codes.includes("wind_resistant_layers")); // wind 25 km/h
  assert.ok(codes.includes("sheltered_break_spot"));
  for (const c of plan.checklist) assert.ok(c.text && c.text.length > 5, c.code);
});

test("no forecast coverage throws a coded 422 error", () => {
  assert.throws(
    () => buildShiftPlan({ startAt: "2027-06-01T04:00:00+05:30", endAt: "2027-06-01T08:00:00+05:30" }, forecast),
    (err) => err.code === "NO_FORECAST_COVERAGE" && err.statusCode === 422
  );
});

test("invalid window throws", () => {
  assert.throws(
    () => buildShiftPlan({ startAt: "2026-12-21T10:00:00+05:30", endAt: "2026-12-21T04:30:00+05:30" }, forecast),
    (err) => err.code === "INVALID_SHIFT_WINDOW"
  );
});
