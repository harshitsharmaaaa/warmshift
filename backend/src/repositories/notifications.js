"use strict";
const { TABLES, putItem, queryByKey } = require("../services/db");

/**
 * Insert a notification only if its deterministic id does not already exist.
 * Returns true when inserted, false when it was a duplicate.
 */
async function createNotificationOnce(notification) {
  try {
    await putItem(TABLES.notifications, notification, "attribute_not_exists(notificationId)");
    return true;
  } catch (err) {
    if (err && err.name === "ConditionalCheckFailedException") return false;
    throw err;
  }
}

async function listNotifications(workerId, limit = 50) {
  const items = await queryByKey(TABLES.notifications, "workerId", workerId);
  return items
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, limit);
}

module.exports = { createNotificationOnce, listNotifications };
