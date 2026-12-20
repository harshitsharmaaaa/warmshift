"use strict";

const { resolveCheckinState, overdueNotificationId } = require("../domain/checkins");
const checkinsRepo = require("../repositories/checkins");
const { createNotificationOnce } = require("../repositories/notifications");
const { HttpError } = require("../handlers/http");

function graceMinutes() {
  const n = parseInt(process.env.CHECKIN_GRACE_MINUTES || "15", 10);
  return Number.isFinite(n) && n >= 0 ? n : 15;
}

function formatTimeInKolkata(iso) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

/**
 * Advance all of a worker's check-ins to their effective state at `nowIso`.
 * Overdue check-ins are escalated exactly once: the notification id is a
 * deterministic function of the check-in id and insertion is conditional,
 * so repeated runs never create duplicates.
 */
async function processDueCheckins({ workerId, nowIso }) {
  const now = nowIso || new Date().toISOString();
  if (isNaN(new Date(now))) throw new HttpError(400, "now must be a valid ISO timestamp", "VALIDATION_ERROR");
  const grace = graceMinutes();
  const checkins = await checkinsRepo.listByWorker(workerId);

  let dueNow = 0;
  const escalated = [];
  let notificationsCreated = 0;

  for (const c of checkins) {
    if (c.status === "Completed" || c.status === "Overdue") continue;
    const resolved = resolveCheckinState(c, now, grace);
    if (resolved === "Due" && c.status !== "Due") {
      await checkinsRepo.updateCheckin(workerId, c.checkInId, { status: "Due" }, "attribute_exists(checkInId)");
      dueNow++;
    } else if (resolved === "Overdue") {
      await checkinsRepo.updateCheckin(
        workerId,
        c.checkInId,
        { status: "Overdue", escalatedAt: now },
        "attribute_exists(checkInId)"
      );
      escalated.push(c.checkInId);
      const created = await createNotificationOnce({
        notificationId: overdueNotificationId(c.checkInId),
        workerId,
        shiftId: c.shiftId,
        checkInId: c.checkInId,
        type: "OVERDUE_CHECKIN",
        buddyName: c.buddyName,
        dueAt: c.dueAt,
        title: `${c.buddyName} has not heard from the worker`,
        message: `A check-in due at ${formatTimeInKolkata(c.dueAt)} IST was not confirmed within the ${grace}-minute grace period. This in-app alert lets the buddy follow up.`,
        createdAt: now,
        readAt: null,
      });
      if (created) notificationsCreated++;
    }
  }

  return { now, graceMinutes: grace, dueNow, escalated, notificationsCreated };
}

module.exports = { processDueCheckins, graceMinutes };
