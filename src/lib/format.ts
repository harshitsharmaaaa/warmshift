const TZ = "Asia/Kolkata";

export function fmtTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function fmtDateTime(iso: string): string {
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: TZ,
      weekday: "short",
      day: "numeric",
      month: "short",
    }).format(new Date(iso)) +
    ", " +
    fmtTime(iso)
  );
}

/** "2026-12-21T05:00" -> "5:00 AM" */
export function fmtLocalHour(timeLocal: string): string {
  const m = timeLocal.match(/T(\d{2}):(\d{2})/);
  if (!m) return timeLocal;
  let h = Number(m[1]);
  const suffix = h >= 12 ? "PM" : "AM";
  h = h % 12 === 0 ? 12 : h % 12;
  return `${h}:${m[2]} ${suffix}`;
}

export function kolkataYMD(addDays = 0): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const base = new Date(
    Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day")) + addDays)
  );
  return `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, "0")}-${String(
    base.getUTCDate()
  ).padStart(2, "0")}`;
}

export function greetingKey(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", { timeZone: TZ, hour: "2-digit", hour12: false }).format(new Date())
  );
  if (hour >= 5 && hour < 12) return "goodMorning";
  if (hour >= 12 && hour < 17) return "goodAfternoon";
  if (hour >= 17 && hour < 21) return "goodEvening";
  return "goodNight";
}

export function pickShift<T extends { startAt: string; status: string }>(shifts: T[]): T | null {
  if (!shifts.length) return null;
  const now = Date.now();
  const active = shifts.find((s) => s.status === "Active");
  if (active) return active;
  const upcoming = shifts
    .filter((s) => new Date(s.startAt).getTime() >= now - 6 * 3600000)
    .sort((a, b) => +new Date(a.startAt) - +new Date(b.startAt));
  return upcoming[0] ?? null;
}
