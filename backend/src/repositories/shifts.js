"use strict";
const { TABLES, putItem, getItemByKey, queryByKey, updateFields } = require("../services/db");

async function createShift(shift) {
  await putItem(TABLES.shifts, shift);
  return shift;
}

async function getShift(workerId, shiftId) {
  return getItemByKey(TABLES.shifts, { workerId, shiftId });
}

async function listShifts(workerId) {
  const items = await queryByKey(TABLES.shifts, "workerId", workerId);
  return items.sort((a, b) => String(b.startAt).localeCompare(String(a.startAt)));
}

async function updateShift(workerId, shiftId, updates) {
  return updateFields(TABLES.shifts, { workerId, shiftId }, updates);
}

module.exports = { createShift, getShift, listShifts, updateShift };
