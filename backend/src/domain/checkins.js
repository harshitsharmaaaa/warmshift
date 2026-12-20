"use strict";

/**
 * Buddy check-in scheduling and state transitions (pure functions).
 *
 * States: Scheduled -> Due -> Completed
 *                     \-> Overdue (after dueAt + grace, escalated once)
 */

function generateCheckinTimes(startAtIso, endAtIso, intervalMinutes) {
  const start = new Date(startAtIso).getTime();
  const end = new Date(endAtIso).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    const err = new Error("Invalid shift window for check-in generation");
    err.code = "INVALID_SHIFT_WINDOW";
    throw err;
  }
  const intervalMs = Number(intervalMinutes) * 60000;
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
    const err = new Error("Invalid check-in interval");
    err.code = "INVALID_INTERVAL";
    throw err;
  }
  const times = [];
  for (let t = start + intervalMs; t <= end && times.length < 24; t += intervalMs) {
    times.push(new Date(t).toISOString());
  }
  return times;
}

/**
 * Resolve the effective state of a check-in at `nowIso`, given a grace period.
 * Completed and Overdue are terminal here (Overdue stays Overdue until completed).
 * @returns {"Scheduled"|"Due"|"Overdue"|"Completed"}
 */
function resolveCheckinState(checkin, nowIso, graceMinutes) {
  if (checkin.status === "Completed") return "Completed";
  if (checkin.status === "Overdue") return "Overdue";
  const now = new Date(nowIso).getTime();
  const due = new Date(checkin.dueAt).getTime();
  const graceEnd = due + Number(graceMinutes) * 60000;
  if (now >= graceEnd) return "Overdue";
  if (now >= due) return "Due";
  return "Scheduled";
}

/** Deterministic notification id per check-in: the backbone of de-duplication. */
function overdueNotificationId(checkInId) {
  return `overdue-${checkInId}`;
}

module.exports = { generateCheckinTimes, resolveCheckinState, overdueNotificationId };
