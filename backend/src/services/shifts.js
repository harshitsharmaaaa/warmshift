"use strict";

const crypto = require("node:crypto");
const { fetchForecast } = require("./weather");
const { buildShiftPlan } = require("../domain/plan");
const { generateCheckinTimes } = require("../domain/checkins");
const shiftsRepo = require("../repositories/shifts");
const checkinsRepo = require("../repositories/checkins");
const { HttpError, requireFields } = require("../handlers/http");

function validateShiftInput(body) {
  requireFields(body, ["location", "occupation", "startAt", "endAt", "buddyName"]);
  const loc = body.location;
  if (typeof loc !== "object" || loc.latitude === undefined || loc.longitude === undefined) {
    throw new HttpError(400, "location.latitude and location.longitude are required", "VALIDATION_ERROR");
  }
  const lat = Number(loc.latitude);
  const lon = Number(loc.longitude);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new HttpError(400, "Invalid latitude", "VALIDATION_ERROR");
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new HttpError(400, "Invalid longitude", "VALIDATION_ERROR");
  if (typeof body.buddyName !== "string" || body.buddyName.trim().length < 1 || body.buddyName.trim().length > 40) {
    throw new HttpError(400, "buddyName must be 1-40 characters (first name only)", "VALIDATION_ERROR");
  }
  const start = new Date(body.startAt);
  const end = new Date(body.endAt);
  if (isNaN(start) || isNaN(end)) throw new HttpError(400, "startAt and endAt must be valid ISO timestamps", "VALIDATION_ERROR");
  if (end <= start) throw new HttpError(400, "endAt must be after startAt", "VALIDATION_ERROR");
  const interval = body.checkinIntervalMinutes === undefined ? 90 : Number(body.checkinIntervalMinutes);
  if (!Number.isInteger(interval) || interval < 15 || interval > 240) {
    throw new HttpError(400, "checkinIntervalMinutes must be an integer between 15 and 240", "VALIDATION_ERROR");
  }
  return { lat, lon, start, end, interval };
}

async function createShift(body, workerId) {
  const { lat, lon, start, end, interval } = validateShiftInput(body);
  const forecast = await fetchForecast({ latitude: lat, longitude: lon });
  const plan = buildShiftPlan({ startAt: start.toISOString(), endAt: end.toISOString() }, forecast);

  const shift = {
    shiftId: crypto.randomUUID(),
    workerId,
    workerName: typeof body.workerName === "string" && body.workerName.trim() ? body.workerName.trim() : "Demo Rider",
    location: {
      name: String(body.location.name || "Custom location"),
      admin1: body.location.admin1 || null,
      country: body.location.country || null,
      latitude: lat,
      longitude: lon,
      timezone: body.location.timezone || "Asia/Kolkata",
    },
    occupation: String(body.occupation),
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    buddyName: body.buddyName.trim(),
    checkinIntervalMinutes: interval,
    status: "Scheduled",
    plan,
    createdAt: new Date().toISOString(),
  };
  await shiftsRepo.createShift(shift);

  const times = generateCheckinTimes(shift.startAt, shift.endAt, interval);
  for (const dueAt of times) {
    await checkinsRepo.createCheckin({
      checkInId: crypto.randomUUID(),
      shiftId: shift.shiftId,
      workerId,
      buddyName: shift.buddyName,
      dueAt,
      status: "Scheduled",
      completedAt: null,
      escalatedAt: null,
      createdAt: new Date().toISOString(),
    });
  }
  return shift;
}

async function getShiftOr404(workerId, shiftId) {
  const shift = await shiftsRepo.getShift(workerId, shiftId);
  if (!shift) throw new HttpError(404, "Shift not found", "NOT_FOUND");
  return shift;
}

async function regeneratePlan(workerId, shiftId) {
  const shift = await getShiftOr404(workerId, shiftId);
  const forecast = await fetchForecast({ latitude: shift.location.latitude, longitude: shift.location.longitude });
  const plan = buildShiftPlan({ startAt: shift.startAt, endAt: shift.endAt }, forecast);
  const updated = await shiftsRepo.updateShift(workerId, shiftId, { plan });
  return { ...shift, plan: updated.plan || plan };
}

async function startShift(workerId, shiftId) {
  const shift = await getShiftOr404(workerId, shiftId);
  if (shift.status === "Completed") throw new HttpError(409, "This shift is already completed", "CONFLICT");
  if (shift.status === "Active") return shift;
  return shiftsRepo.updateShift(workerId, shiftId, { status: "Active", startedAt: new Date().toISOString() });
}

module.exports = { createShift, getShiftOr404, regeneratePlan, startShift, validateShiftInput };
