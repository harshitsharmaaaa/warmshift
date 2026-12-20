"use strict";

const crypto = require("node:crypto");
const { TABLES, queryByKey, deleteByKey } = require("./db");
const shiftsRepo = require("../repositories/shifts");
const checkinsRepo = require("../repositories/checkins");
const { createShift } = require("./shifts");
const { processDueCheckins } = require("./processor");
const { HttpError } = require("../handlers/http");

const DEMO_LOCATION = {
  name: "Jaipur",
  admin1: "Rajasthan",
  country: "India",
  latitude: 26.9124,
  longitude: 75.7873,
  timezone: "Asia/Kolkata",
};

/** Date (YYYY-MM-DD) of `date` in Asia/Kolkata, plus `addDays`. */
function kolkataDatePlus(date, addDays) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t).value;
  const base = new Date(Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")) + addDays));
  const y = base.getUTCFullYear();
  const m = String(base.getUTCMonth() + 1).padStart(2, "0");
  const d = String(base.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function wipeWorker(workerId) {
  const shifts = await queryByKey(TABLES.shifts, "workerId", workerId);
  for (const s of shifts) await deleteByKey(TABLES.shifts, { workerId, shiftId: s.shiftId });
  const checkins = await queryByKey(TABLES.checkins, "workerId", workerId);
  for (const c of checkins) await deleteByKey(TABLES.checkins, { workerId, checkInId: c.checkInId });
  const notifications = await queryByKey(TABLES.notifications, "workerId", workerId);
  for (const n of notifications) await deleteByKey(TABLES.notifications, { workerId, notificationId: n.notificationId });
}

/** Create one deterministic overdue check-in on the worker's latest shift and escalate it now. */
async function createDemoOverdue(workerId) {
  const shifts = await shiftsRepo.listShifts(workerId);
  if (!shifts.length) {
    throw new HttpError(409, "No shift exists yet. Run the demo reset first.", "NO_SHIFT");
  }
  const shift = shifts[0];
  const dueAt = new Date(Date.now() - 2 * 3600000).toISOString();
  const checkin = {
    checkInId: crypto.randomUUID(),
    shiftId: shift.shiftId,
    workerId,
    buddyName: shift.buddyName,
    dueAt,
    status: "Scheduled",
    completedAt: null,
    escalatedAt: null,
    createdAt: new Date().toISOString(),
  };
  await checkinsRepo.createCheckin(checkin);
  const processed = await processDueCheckins({ workerId });
  const updated = await checkinsRepo.getCheckin(workerId, checkin.checkInId);
  return { checkin: updated, processed };
}

/** Reset the demo worker's data and seed the canonical demo experience. */
async function resetDemo(workerId) {
  await wipeWorker(workerId);
  const ymd = kolkataDatePlus(new Date(), 1); // tomorrow morning
  const shift = await createShift(
    {
      workerName: "Demo Rider",
      location: DEMO_LOCATION,
      occupation: "Delivery rider",
      startAt: `${ymd}T04:30:00+05:30`,
      endAt: `${ymd}T10:00:00+05:30`,
      buddyName: "Priya",
      checkinIntervalMinutes: 90,
    },
    workerId
  );
  const overdue = await createDemoOverdue(workerId);
  const checkins = await checkinsRepo.listByShift(shift.shiftId);
  return {
    shiftId: shift.shiftId,
    shiftStartAt: shift.startAt,
    shiftEndAt: shift.endAt,
    overallBand: shift.plan.overallBand,
    checkinsSeeded: checkins.length,
    demoOverdueCheckInId: overdue.checkin.checkInId,
    notificationsCreated: overdue.processed.notificationsCreated,
  };
}

module.exports = { resetDemo, createDemoOverdue, DEMO_LOCATION, kolkataDatePlus };
