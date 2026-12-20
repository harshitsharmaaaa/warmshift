"use strict";
const { ok, wrap, parseBody, workerIdOf } = require("./http");
const { createShift, getShiftOr404, regeneratePlan, startShift } = require("../services/shifts");
const shiftsRepo = require("../repositories/shifts");

exports.createShift = wrap(async (event) => {
  const body = parseBody(event);
  const shift = await createShift(body, workerIdOf(event, body));
  return ok(shift, 201);
});

exports.listShifts = wrap(async (event) => {
  const shifts = await shiftsRepo.listShifts(workerIdOf(event));
  return ok({ shifts, count: shifts.length });
});

exports.getShift = wrap(async (event) => {
  const shift = await getShiftOr404(workerIdOf(event), event.pathParameters.shiftId);
  return ok(shift);
});

exports.getShiftPlan = wrap(async (event) => {
  const shift = await regeneratePlan(workerIdOf(event), event.pathParameters.shiftId);
  return ok({ shiftId: shift.shiftId, plan: shift.plan });
});

exports.startShift = wrap(async (event) => {
  const body = parseBody(event);
  const shift = await startShift(workerIdOf(event, body), event.pathParameters.shiftId);
  return ok(shift);
});
