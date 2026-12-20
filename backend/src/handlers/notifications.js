"use strict";
const { ok, wrap, workerIdOf } = require("./http");
const { listNotifications } = require("../repositories/notifications");

exports.listNotifications = wrap(async (event) => {
  const notifications = await listNotifications(workerIdOf(event));
  return ok({ notifications, count: notifications.length });
});
