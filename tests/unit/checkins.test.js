"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  generateCheckinTimes,
  resolveCheckinState,
  overdueNotificationId,
} = require("../../backend/src/domain/checkins");
const { validateShiftInput } = require("../../backend/src/services/shifts");
const { kolkataDatePlus } = require("../../backend/src/services/demo");

test("check-in times are generated every interval inside the shift", () => {
  const times = generateCheckinTimes("2026-12-21T04:30:00+05:30", "2026-12-21T10:00:00+05:30", 90);
  assert.deepEqual(
    times.map((t) => new Date(t).toISOString()),
    [
      "2026-12-21T06:00:00+05:30",
      "2026-12-21T07:30:00+05:30",
      "2026-12-21T09:00:00+05:30",
    ].map((t) => new Date(t).toISOString())
  );
});

test("invalid check-in generation inputs throw", () => {
  assert.throws(() => generateCheckinTimes("2026-12-21T10:00:00Z", "2026-12-21T04:00:00Z", 90));
  assert.throws(() => generateCheckinTimes("2026-12-21T04:00:00Z", "2026-12-21T10:00:00Z", 0));
});

test("state transitions respect the grace period boundary", () => {
  const c = { status: "Scheduled", dueAt: "2026-12-21T06:00:00+05:30" };
  assert.equal(resolveCheckinState(c, "2026-12-21T05:59:00+05:30", 15), "Scheduled");
  assert.equal(resolveCheckinState(c, "2026-12-21T06:00:00+05:30", 15), "Due");
  assert.equal(resolveCheckinState(c, "2026-12-21T06:14:00+05:30", 15), "Due");
  assert.equal(resolveCheckinState(c, "2026-12-21T06:15:00+05:30", 15), "Overdue");
  assert.equal(resolveCheckinState({ ...c, status: "Completed" }, "2026-12-21T09:00:00+05:30", 15), "Completed");
  assert.equal(resolveCheckinState({ ...c, status: "Overdue" }, "2026-12-21T05:00:00+05:30", 15), "Overdue");
});

test("overdue notification id is deterministic (duplicate-escalation guard)", () => {
  assert.equal(overdueNotificationId("abc-123"), "overdue-abc-123");
  assert.equal(overdueNotificationId("abc-123"), overdueNotificationId("abc-123"));
  assert.notEqual(overdueNotificationId("abc-123"), overdueNotificationId("xyz-999"));
});

test("shift validation rejects bad input", () => {
  const base = {
    location: { name: "Jaipur", latitude: 26.91, longitude: 75.79 },
    occupation: "Delivery rider",
    startAt: "2026-12-21T04:30:00+05:30",
    endAt: "2026-12-21T10:00:00+05:30",
    buddyName: "Priya",
  };
  assert.throws(() => validateShiftInput({ ...base, endAt: base.startAt }), /endAt must be after startAt/);
  assert.throws(() => validateShiftInput({ ...base, buddyName: "" }), /buddyName/);
  assert.throws(() => validateShiftInput({ ...base, checkinIntervalMinutes: 5 }), /checkinIntervalMinutes/);
  assert.throws(() => validateShiftInput({ ...base, location: { latitude: 999, longitude: 0 } }), /latitude/);
  assert.throws(() => validateShiftInput({ occupation: "x" }), /Missing required field/);
  const ok = validateShiftInput(base);
  assert.equal(ok.interval, 90); // default
});

test("kolkataDatePlus computes the next-day date in Asia/Kolkata", () => {
  // 2026-12-20T20:00Z is already 2026-12-21 01:30 in Kolkata
  assert.equal(kolkataDatePlus(new Date("2026-12-20T20:00:00Z"), 1), "2026-12-22");
  assert.equal(kolkataDatePlus(new Date("2026-12-20T10:00:00Z"), 1), "2026-12-21");
});
