"use strict";
const { TABLES, putItem, getItemByKey, queryByKey, updateFields } = require("../services/db");

async function createCheckin(checkin) {
  await putItem(TABLES.checkins, checkin);
  return checkin;
}

async function getCheckin(workerId, checkInId) {
  return getItemByKey(TABLES.checkins, { workerId, checkInId });
}

async function listByShift(shiftId) {
  const items = await queryByKey(TABLES.checkins, "shiftId", shiftId, "GSI1");
  return items.sort((a, b) => String(a.dueAt).localeCompare(String(b.dueAt)));
}

async function listByWorker(workerId) {
  const items = await queryByKey(TABLES.checkins, "workerId", workerId);
  return items.sort((a, b) => String(a.dueAt).localeCompare(String(b.dueAt)));
}

async function updateCheckin(workerId, checkInId, updates, conditionExpression) {
  return updateFields(TABLES.checkins, { workerId, checkInId }, updates, conditionExpression);
}

module.exports = { createCheckin, getCheckin, listByShift, listByWorker, updateCheckin };
