"use strict";
const crypto = require("node:crypto");
const { ok, wrap, parseBody, workerIdOf, HttpError } = require("./http");
const { getShiftOr404 } = require("../services/shifts");
const { processDueCheckins } = require("../services/processor");
const { resolveCheckinState } = require("../domain/checkins");
const checkinsRepo = require("../repositories/checkins");

exports.listCheckins = wrap(async (event) => {
  const workerId = workerIdOf(event);
  const shift = await getShiftOr404(workerId, event.pathParameters.shiftId);
  const checkins = await checkinsRepo.listByShift(shift.shiftId);
  const now = new Date().toISOString();
  const grace = parseInt(process.env.CHECKIN_GRACE_MINUTES || "15", 10) || 15;
  const withState = checkins.map((c) => ({ ...c, effectiveStatus: resolveCheckinState(c, now, grace) }));
  return ok({ shiftId: shift.shiftId, checkins: withState, count: withState.length });
});

exports.createCheckin = wrap(async (event) => {
  const body = parseBody(event);
  const workerId = workerIdOf(event, body);
  const shift = await getShiftOr404(workerId, event.pathParameters.shiftId);
  let dueAt = body.dueAt;
  if (!dueAt && body.dueInMinutes !== undefined) {
    dueAt = new Date(Date.now() + Number(body.dueInMinutes) * 60000).toISOString();
  }
  if (!dueAt || isNaN(new Date(dueAt))) {
    throw new HttpError(400, "dueAt (ISO timestamp) or dueInMinutes is required", "VALIDATION_ERROR");
  }
  const checkin = {
    checkInId: crypto.randomUUID(),
    shiftId: shift.shiftId,
    workerId,
    buddyName: typeof body.buddyName === "string" && body.buddyName.trim() ? body.buddyName.trim() : shift.buddyName,
    dueAt: new Date(dueAt).toISOString(),
    status: "Scheduled",
    completedAt: null,
    escalatedAt: null,
    createdAt: new Date().toISOString(),
  };
  await checkinsRepo.createCheckin(checkin);
  return ok(checkin, 201);
});

exports.completeCheckin = wrap(async (event) => {
  const body = parseBody(event);
  const workerId = workerIdOf(event, body);
  const { checkInId } = event.pathParameters;
  const existing = await checkinsRepo.getCheckin(workerId, checkInId);
  if (!existing) throw new HttpError(404, "Check-in not found", "NOT_FOUND");
  if (existing.status === "Completed") {
    throw new HttpError(409, "This check-in is already completed", "CONFLICT");
  }
  const updated = await checkinsRepo.updateCheckin(
    workerId,
    checkInId,
    { status: "Completed", completedAt: new Date().toISOString() },
    "attribute_exists(checkInId)"
  );
  return ok(updated);
});

exports.processDue = wrap(async (event) => {
  const body = parseBody(event);
  const result = await processDueCheckins({ workerId: workerIdOf(event, body), nowIso: body.now });
  return ok(result);
});
