import type {
  Checkin,
  LocationInfo,
  NotificationItem,
  Shift,
  WeatherForecast,
} from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3000";

export const WORKER_ID =
  process.env.NEXT_PUBLIC_DEMO_WORKER_ID || "demo-worker";

interface Envelope<T> {
  ok: boolean;
  data: T;
  error?: { code: string; message: string };
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...init,
    });
  } catch {
    throw new Error(
      "Could not reach the local WarmShift backend. Start it with `pnpm dev` (SAM local API on port 3000)."
    );
  }
  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!json || !json.ok) {
    throw new Error(
      json?.error?.message || `Request failed (${res.status}): ${path}`
    );
  }
  return json.data;
}

const w = `workerId=${encodeURIComponent(WORKER_ID)}`;

export const api = {
  health: () => req<{ status: string }>("/health"),
  processDue: () =>
    req("/api/checkins/process-due", {
      method: "POST",
      body: JSON.stringify({ workerId: WORKER_ID }),
    }),
  weather: (lat: number, lon: number) =>
    req<WeatherForecast>(`/api/weather?latitude=${lat}&longitude=${lon}&forecastDays=3`),
  geocode: (q: string) =>
    req<{ query: string; results: LocationInfo[] }>(
      `/api/geocode?q=${encodeURIComponent(q)}`
    ),
  listShifts: () => req<{ shifts: Shift[] }>(`/api/shifts?${w}`),
  createShift: (payload: Record<string, unknown>) =>
    req<Shift>("/api/shifts", {
      method: "POST",
      body: JSON.stringify({ ...payload, workerId: WORKER_ID }),
    }),
  startShift: (shiftId: string) =>
    req<Shift>(`/api/shifts/${shiftId}/start`, {
      method: "POST",
      body: JSON.stringify({ workerId: WORKER_ID }),
    }),
  listCheckins: (shiftId: string) =>
    req<{ checkins: Checkin[] }>(`/api/shifts/${shiftId}/checkins?${w}`),
  completeCheckin: (checkInId: string) =>
    req<Checkin>(`/api/checkins/${checkInId}/complete`, {
      method: "POST",
      body: JSON.stringify({ workerId: WORKER_ID }),
    }),
  notifications: () =>
    req<{ notifications: NotificationItem[] }>(`/api/notifications?${w}`),
  demoReset: () =>
    req("/api/demo/reset", {
      method: "POST",
      body: JSON.stringify({ workerId: WORKER_ID }),
    }),
  demoOverdue: () =>
    req("/api/demo/overdue", {
      method: "POST",
      body: JSON.stringify({ workerId: WORKER_ID }),
    }),
};
