"use client";

import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  AlarmClockCheck,
  Bell,
  BellRing,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  CirclePlay,
  Clock,
  CloudRain,
  Droplets,
  Flame,
  Globe,
  HeartHandshake,
  LayoutDashboard,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Siren,
  Snowflake,
  Sunrise,
  Thermometer,
  TimerOff,
  Umbrella,
  User,
  Users,
  Wind,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  bandText,
  occupations,
  reasonText,
  recommendationText,
  t,
  weatherCodeText,
  type Lang,
} from "@/lib/i18n";
import { fmtDateTime, fmtLocalHour, fmtTime, greetingKey, kolkataYMD, pickShift } from "@/lib/format";
import type {
  Checkin,
  LocationInfo,
  NotificationItem,
  RiskBand,
  Shift,
  WeatherForecast,
} from "@/lib/types";

type View = "dashboard" | "plan" | "checkins" | "alerts";

const JAIPUR: LocationInfo = {
  name: "Jaipur",
  admin1: "Rajasthan",
  country: "India",
  latitude: 26.9124,
  longitude: 75.7873,
  timezone: "Asia/Kolkata",
};

const PRESETS: LocationInfo[] = [
  JAIPUR,
  { name: "Delhi", admin1: "Delhi", country: "India", latitude: 28.6139, longitude: 77.209, timezone: "Asia/Kolkata" },
  { name: "Mumbai", admin1: "Maharashtra", country: "India", latitude: 19.076, longitude: 72.8777, timezone: "Asia/Kolkata" },
  { name: "Bengaluru", admin1: "Karnataka", country: "India", latitude: 12.9716, longitude: 77.5946, timezone: "Asia/Kolkata" },
  { name: "Chennai", admin1: "Tamil Nadu", country: "India", latitude: 13.0827, longitude: 80.2707, timezone: "Asia/Kolkata" },
  { name: "Kolkata", admin1: "West Bengal", country: "India", latitude: 22.5726, longitude: 88.3639, timezone: "Asia/Kolkata" },
  { name: "Lucknow", admin1: "Uttar Pradesh", country: "India", latitude: 26.8467, longitude: 80.9462, timezone: "Asia/Kolkata" },
  { name: "Indore", admin1: "Madhya Pradesh", country: "India", latitude: 22.7196, longitude: 75.8577, timezone: "Asia/Kolkata" },
];

function bandStyles(band: RiskBand): string {
  switch (band) {
    case "High":
      return "bg-red-700 text-white border-red-700";
    case "Elevated":
      return "bg-orange-100 text-orange-900 border-orange-300";
    case "Watch":
      return "bg-amber-100 text-amber-900 border-amber-300";
    default:
      return "bg-emerald-100 text-emerald-900 border-emerald-300";
  }
}

function bandBar(band: RiskBand): string {
  switch (band) {
    case "High":
      return "bg-red-600";
    case "Elevated":
      return "bg-orange-500";
    case "Watch":
      return "bg-amber-500";
    default:
      return "bg-emerald-500";
  }
}

function statusChip(status: string, lang: Lang) {
  const map: Record<string, { cls: string; label: string }> = {
    Scheduled: { cls: "bg-stone-200 text-stone-800 border-stone-300", label: t(lang, "stScheduled") },
    Due: { cls: "bg-amber-100 text-amber-900 border-amber-300", label: t(lang, "stDue") },
    Completed: { cls: "bg-emerald-100 text-emerald-900 border-emerald-300", label: t(lang, "stCompleted") },
    Overdue: { cls: "bg-red-700 text-white border-red-700", label: t(lang, "stOverdue") },
    Active: { cls: "bg-emerald-700 text-white border-emerald-700", label: t(lang, "shiftActive") },
  };
  const s = map[status] ?? { cls: "bg-stone-200 text-stone-800 border-stone-300", label: status };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>
      {s.label}
    </span>
  );
}

/** Convert a wall-clock date+time in `tz` to an ISO instant. */
function wallToInstant(dateStr: string, timeStr: string, tz: string): string {
  const [y, mo, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const asUTC = Date.UTC(y, mo - 1, d, hh, mm);
  const local = new Date(new Date(asUTC).toLocaleString("en-US", { timeZone: tz })).getTime();
  const utcBack = new Date(new Date(asUTC).toLocaleString("en-US", { timeZone: "UTC" })).getTime();
  const offsetMs = local - utcBack;
  return new Date(asUTC - offsetMs).toISOString();
}

function subscribeLang(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}
function getLangSnapshot(): Lang {
  return window.localStorage.getItem("warmshift-lang") === "hi" ? "hi" : "en";
}
function getServerLangSnapshot(): Lang {
  return "en";
}

function WarmShiftApp() {
  const storedLang = useSyncExternalStore(subscribeLang, getLangSnapshot, getServerLangSnapshot);
  const [langOverride, setLangOverride] = useState<Lang | null>(null);
  const lang: Lang = langOverride ?? storedLang;
  const setLang = (l: Lang) => {
    setLangOverride(l);
    try {
      window.localStorage.setItem("warmshift-lang", l);
    } catch {
      /* storage unavailable */
    }
  };
  const [view, setView] = useState<View>("dashboard");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [weather, setWeather] = useState<WeatherForecast | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [checklistDone, setChecklistDone] = useState<Record<string, boolean>>({});

  // Shift form state
  const [formQuery, setFormQuery] = useState("Jaipur, Rajasthan");
  const [pickedLocation, setPickedLocation] = useState<LocationInfo>(JAIPUR);
  const [geoResults, setGeoResults] = useState<LocationInfo[]>([]);
  const [geoOpen, setGeoOpen] = useState(false);
  const [workerName, setWorkerName] = useState("Demo Rider");
  const [occupation, setOccupation] = useState("Delivery rider");
  const [buddyName, setBuddyName] = useState("Priya");
  const [date, setDate] = useState(() => kolkataYMD(1));
  const [startTime, setStartTime] = useState("04:30");
  const [endTime, setEndTime] = useState("10:00");
  const [interval, setInterval] = useState("90");

  const timelineRef = useRef<HTMLDivElement>(null);

  const selectedShift =
    shifts.find((s) => s.shiftId === selectedShiftId) ?? pickShift(shifts);
  const plan = selectedShift?.plan ?? null;

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 6000);
  }, []);

  const loadShiftDetails = useCallback(async (shift: Shift | null, loc: LocationInfo) => {
    if (shift) {
      try {
        const c = await api.listCheckins(shift.shiftId);
        setCheckins(c.checkins);
      } catch {
        setCheckins([]);
      }
    } else {
      setCheckins([]);
    }
    try {
      setWeather(await api.weather(loc.latitude, loc.longitude));
    } catch {
      setWeather(null);
    }
  }, []);

  const loadAll = useCallback(
    async (preferredShiftId?: string | null) => {
      try {
        await api.processDue().catch(() => undefined);
        const [shiftRes, notifRes] = await Promise.all([api.listShifts(), api.notifications()]);
        setError(null);
        setShifts(shiftRes.shifts);
        setNotifications(notifRes.notifications);
        const preferred = preferredShiftId
          ? shiftRes.shifts.find((s) => s.shiftId === preferredShiftId)
          : undefined;
        const effective = preferred ?? pickShift(shiftRes.shifts);
        if (effective) {
          setSelectedShiftId(effective.shiftId);
          await loadShiftDetails(effective, effective.location);
        } else {
          setSelectedShiftId(null);
          await loadShiftDetails(null, JAIPUR);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setLoading(false);
      }
    },
    [loadShiftDetails]
  );

  // Initial load: synchronizes state from the external local API; all
  // setState calls happen in async continuations after fetch resolves.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial external-data load (async continuations only)
    loadAll();
  }, [loadAll]);

  // Periodic due-processing while the dashboard is open (spec)
  useEffect(() => {
    const id = window.setInterval(async () => {
      try {
        await api.processDue();
        const notifRes = await api.notifications();
        setNotifications(notifRes.notifications);
        if (selectedShiftId) {
          const c = await api.listCheckins(selectedShiftId);
          setCheckins(c.checkins);
        }
      } catch {
        /* backend temporarily unreachable — keep last known state */
      }
    }, 30000);
    return () => window.clearInterval(id);
  }, [selectedShiftId]);

  // Geocoding search (debounced)
  useEffect(() => {
    if (!geoOpen) return;
    const q = formQuery.trim();
    if (q.length < 2) return; // dropdown is hidden below 2 chars (see render)
    const id = window.setTimeout(async () => {
      try {
        const res = await api.geocode(q);
        setGeoResults(res.results);
      } catch {
        setGeoResults([]);
      }
    }, 400);
    return () => window.clearTimeout(id);
  }, [formQuery, geoOpen]);

  async function selectShift(shiftId: string) {
    setSelectedShiftId(shiftId);
    const s = shifts.find((x) => x.shiftId === shiftId);
    if (s) await loadShiftDetails(s, s.location);
  }

  async function handleCreateShift(e: React.FormEvent) {
    e.preventDefault();
    setBusy("create");
    setError(null);
    try {
      if (endTime <= startTime) throw new Error(t(lang, "endBeforeStart"));
      const tz = pickedLocation.timezone || "Asia/Kolkata";
      const payload = {
        workerName,
        location: pickedLocation,
        occupation,
        startAt: wallToInstant(date, startTime, tz),
        endAt: wallToInstant(date, endTime, tz),
        buddyName: buddyName.trim(),
        checkinIntervalMinutes: Number(interval),
      };
      const created = await api.createShift(payload);
      showNotice(t(lang, "shiftCreated"));
      await loadAll();
      setSelectedShiftId(created.shiftId);
      await loadShiftDetails(created, created.location);
      window.setTimeout(() => timelineRef.current?.scrollIntoView({ behavior: "smooth" }), 350);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleStartShift() {
    if (!selectedShift) return;
    setBusy("start");
    try {
      await api.startShift(selectedShift.shiftId);
      showNotice(t(lang, "shiftStarted"));
      await loadAll(selectedShift.shiftId);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleComplete(checkin: Checkin) {
    setBusy(`complete-${checkin.checkInId}`);
    try {
      await api.completeCheckin(checkin.checkInId);
      showNotice(t(lang, "checkinDone"));
      await loadAll(selectedShiftId);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleSimulateOverdue() {
    setBusy("overdue");
    try {
      await api.demoOverdue();
      showNotice(t(lang, "overdueDemoDone"));
      await loadAll(selectedShiftId);
      setView("checkins");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleResetDemo() {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 5000);
      return;
    }
    setBusy("reset");
    setConfirmReset(false);
    try {
      await api.demoReset();
      showNotice(t(lang, "demoResetDone"));
      setView("dashboard");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }

  const now = new Date();
  const currentHour =
    weather?.hourly.filter((h) => new Date(h.at).getTime() <= now.getTime()).pop() ??
    weather?.hourly[0] ??
    null;

  const effectiveCheckins = checkins.map((c) => ({
    ...c,
    eff: c.effectiveStatus ?? c.status,
  }));
  const nextCheckin =
    effectiveCheckins.find((c) => c.eff !== "Completed") ?? null;

  const navItems: { key: View; label: string; icon: React.ReactNode }[] = [
    { key: "dashboard", label: t(lang, "navDashboard"), icon: <LayoutDashboard className="h-5 w-5" /> },
    { key: "plan", label: t(lang, "navPlan"), icon: <CalendarPlus className="h-5 w-5" /> },
    { key: "checkins", label: t(lang, "navCheckins"), icon: <HeartHandshake className="h-5 w-5" /> },
    { key: "alerts", label: t(lang, "navAlerts"), icon: <Bell className="h-5 w-5" /> },
  ];

  const langToggle = (
    <div className="inline-flex items-center rounded-full border border-line bg-cream p-1 text-sm font-semibold shadow-sm" role="group" aria-label="Language">
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded-full px-3 py-1 ${lang === "en" ? "bg-forest text-white" : "text-muted"}`}
        aria-pressed={lang === "en"}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang("hi")}
        className={`rounded-full px-3 py-1 ${lang === "hi" ? "bg-forest text-white" : "text-muted"}`}
        aria-pressed={lang === "hi"}
      >
        हिंदी
      </button>
    </div>
  );

  const inputCls =
    "mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] text-ink shadow-sm outline-none focus:border-forest-soft focus:ring-2 focus:ring-forest-soft/30";
  const cardCls = "rounded-2xl border border-line bg-cream p-5 shadow-[0_1px_2px_rgba(34,51,43,0.06)]";

  return (
    <div className="min-h-screen lg:flex">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 flex-col bg-forest text-[#EAF2EC] lg:flex">
        <div className="flex items-center gap-3 px-5 pt-6">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400 text-[#22332b]">
            <Sunrise className="h-6 w-6" strokeWidth={2.2} />
          </span>
          <span>
            <span className="block text-lg font-bold leading-tight tracking-tight">WarmShift</span>
            <span className="block text-[11px] leading-snug text-[#B9D2C3]">{t(lang, "tagline")}</span>
          </span>
        </div>

        <nav className="mt-8 space-y-1 px-3" aria-label="WarmShift">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setView(item.key)}
              aria-current={view === item.key ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[15px] font-medium transition-colors ${
                view === item.key ? "bg-white/12 text-white" : "text-[#C9DCD0] hover:bg-white/6 hover:text-white"
              }`}
            >
              {item.icon}
              {item.label}
              {item.key === "alerts" && notifications.length > 0 && (
                <span className="ml-auto rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-[#22332b]">
                  {notifications.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto space-y-4 px-5 pb-6">
          <div className="rounded-xl bg-white/8 p-3.5 text-xs leading-relaxed text-[#C9DCD0]">
            <p className="font-semibold text-white">{t(lang, "howEscalation")}</p>
            <p className="mt-1">{t(lang, "inAppOnly")}</p>
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            disabled={busy === "reset"}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" />
            {confirmReset ? t(lang, "confirmReset") : t(lang, "resetDemo")}
          </button>
          <p className="text-center text-[11px] text-[#9DB8A9]">{t(lang, "demoMode")}</p>
        </div>
      </aside>

      {/* ---------- Main ---------- */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1120px] px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-7">
          {/* Mobile header */}
          <header className="mb-5 flex items-center justify-between gap-3 lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-forest text-amber-300">
                <Sunrise className="h-5 w-5" />
              </span>
              <span className="leading-tight">
                <span className="block text-base font-bold tracking-tight">WarmShift</span>
                <span className="block text-[10px] text-muted">{t(lang, "tagline")}</span>
              </span>
            </div>
            {langToggle}
          </header>
          <div className="mb-5 hidden justify-end lg:flex">{langToggle}</div>

          {error && (
            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
              <Siren className="h-5 w-5 shrink-0" />
              <p className="min-w-[220px] flex-1">{error}</p>
              <button
                type="button"
                onClick={() => { setLoading(true); loadAll(); }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-1.5 font-semibold text-white"
              >
                <RefreshCw className="h-4 w-4" /> {t(lang, "retry")}
              </button>
            </div>
          )}

          {notice && (
            <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900" role="status">
              <ShieldCheck className="h-5 w-5 shrink-0" />
              {notice}
            </div>
          )}

          {loading ? (
            <div className={`${cardCls} flex items-center gap-3 py-10`}>
              <RefreshCw className="h-5 w-5 animate-spin text-forest-soft" />
              <p className="text-sm text-muted">{t(lang, "loading")}</p>
            </div>
          ) : view === "dashboard" ? (
            <>
              {/* Greeting */}
              <div className="mb-6">
                <h1 className="text-[26px] font-bold tracking-tight sm:text-3xl">
                  {t(lang, greetingKey())}
                  {selectedShift ? `, ${selectedShift.workerName.split(" ")[0]}` : ""} 👋
                </h1>
                <p className="mt-1 max-w-xl text-[15px] text-muted">{t(lang, "dashboardIntro")}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-1 text-xs font-medium text-muted">
                  <MapPin className="h-3.5 w-3.5 text-forest-soft" />
                  {(selectedShift?.location.name ?? JAIPUR.name)}
                  {selectedShift?.occupation ? ` · ${selectedShift.occupation}` : ""}
                </p>
              </div>

              {!selectedShift && (
                <div className={`${cardCls} mb-6 flex flex-wrap items-center gap-4`}>
                  <Snowflake className="h-8 w-8 text-weather" />
                  <div className="min-w-[220px] flex-1">
                    <p className="font-semibold">{t(lang, "noShiftYet")}</p>
                    <p className="text-sm text-muted">{t(lang, "dashboardIntro")}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView("plan")}
                    className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 font-semibold text-white"
                  >
                    <CalendarPlus className="h-4 w-4" /> {t(lang, "planShiftCta")}
                  </button>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {/* Current weather */}
                <section className={cardCls} aria-label={t(lang, "currentWeather")}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{t(lang, "currentWeather")}</h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-900">
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-500" /> {t(lang, "liveSource")}
                    </span>
                  </div>
                  {currentHour ? (
                    <>
                      <div className="mt-3 flex items-end gap-3">
                        <Thermometer className="mb-1 h-8 w-8 text-weather" />
                        <p className="text-4xl font-bold tracking-tight">
                          {Math.round(currentHour.temperature)}°
                          <span className="ml-2 text-base font-medium text-muted">
                            {t(lang, "feelsLike")} {Math.round(currentHour.apparentTemperature)}°
                          </span>
                        </p>
                      </div>
                      <p className="mt-1 text-sm font-medium text-weather">
                        {weatherCodeText(lang, currentHour.weatherCode)}
                      </p>
                      <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                        <div className="rounded-xl bg-paper px-2 py-2.5">
                          <Droplets className="mx-auto h-4 w-4 text-weather" />
                          <dd className="mt-1 font-semibold">{Math.round(currentHour.humidity)}%</dd>
                          <dt className="text-[11px] text-muted">{t(lang, "humidity")}</dt>
                        </div>
                        <div className="rounded-xl bg-paper px-2 py-2.5">
                          <Wind className="mx-auto h-4 w-4 text-weather" />
                          <dd className="mt-1 font-semibold">{Math.round(currentHour.windSpeed)} km/h</dd>
                          <dt className="text-[11px] text-muted">{t(lang, "wind")}</dt>
                        </div>
                        <div className="rounded-xl bg-paper px-2 py-2.5">
                          <CloudRain className="mx-auto h-4 w-4 text-weather" />
                          <dd className="mt-1 font-semibold">{Number(currentHour.precipitation).toFixed(1)} mm</dd>
                          <dt className="text-[11px] text-muted">{t(lang, "precipitation")}</dt>
                        </div>
                      </dl>
                      {weather && (
                        <p className="mt-3 text-xs text-muted">
                          {t(lang, "updatedAt")} {fmtTime(weather.fetchedAt)} IST · Open-Meteo
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-muted">{t(lang, "backendDown")}</p>
                  )}
                </section>

                {/* Shift summary */}
                <section className={cardCls} aria-label={t(lang, "upcomingShift")}>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{t(lang, "upcomingShift")}</h2>
                    {selectedShift && statusChip(selectedShift.status, lang)}
                  </div>
                  {selectedShift ? (
                    <>
                      <p className="mt-3 text-lg font-bold leading-snug">
                        {fmtDateTime(selectedShift.startAt)}
                      </p>
                      <p className="text-sm text-muted">
                        → {fmtTime(selectedShift.endAt)} IST · {selectedShift.occupation}
                      </p>
                      <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
                        <Users className="h-4 w-4 text-forest-soft" />
                        {t(lang, "buddy")}: <span className="font-semibold text-ink">{selectedShift.buddyName}</span>
                        <span className="text-xs">· {t(lang, "checkinInterval")} {selectedShift.checkinIntervalMinutes} {t(lang, "minutes")}</span>
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {selectedShift.status === "Scheduled" && (
                          <button
                            type="button"
                            onClick={handleStartShift}
                            disabled={busy === "start"}
                            className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 font-semibold text-white disabled:opacity-60"
                          >
                            <CirclePlay className="h-4 w-4" />
                            {t(lang, "startShift")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setView("plan")}
                          className="inline-flex items-center gap-1 rounded-xl border border-line bg-white px-4 py-2.5 font-semibold text-forest"
                        >
                          {t(lang, "seeTimeline")} <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-muted">—</p>
                  )}
                </section>

                {/* Next check-in */}
                <section className={cardCls} aria-label={t(lang, "nextCheckin")}>
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{t(lang, "nextCheckin")}</h2>
                  {selectedShift && nextCheckin ? (
                    <>
                      <div className="mt-3 flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-lg font-bold text-amber-900">
                          {nextCheckin.buddyName.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-bold leading-tight">{nextCheckin.buddyName}</p>
                          <p className="text-sm text-muted">
                            {t(lang, "dueAt")} {fmtDateTime(nextCheckin.dueAt)} IST
                          </p>
                        </div>
                        <span className="ml-auto">{statusChip(nextCheckin.eff, lang)}</span>
                      </div>
                      {nextCheckin.eff === "Overdue" && (
                        <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-900">
                          <TimerOff className="mt-0.5 h-4 w-4 shrink-0" /> {t(lang, "stOverdue")} — {t(lang, "buddy")} {nextCheckin.buddyName}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => handleComplete(nextCheckin)}
                        disabled={busy === `complete-${nextCheckin.checkInId}` || nextCheckin.eff === "Completed"}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 font-semibold text-white disabled:opacity-60 sm:w-auto"
                      >
                        <HeartHandshake className="h-4 w-4" />
                        {busy === `complete-${nextCheckin.checkInId}` ? "…" : t(lang, "completeCheckin")}
                      </button>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-muted">{selectedShift ? t(lang, "noCheckins") : "—"}</p>
                  )}
                </section>

                {/* Planning signal */}
                {plan && selectedShift && (
                  <section className={`${cardCls} md:col-span-2`} aria-label={t(lang, "planningSignal")}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{t(lang, "planningSignal")}</h2>
                      <span className={`rounded-full border px-3 py-1 text-sm font-bold ${bandStyles(plan.overallBand)}`}>
                        {bandText(lang, plan.overallBand)} · {plan.overallScore}/100
                      </span>
                    </div>
                    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-paper" aria-hidden>
                      <div className={`h-full rounded-full ${bandBar(plan.overallBand)}`} style={{ width: `${plan.overallScore}%` }} />
                    </div>
                    <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted">{t(lang, "whyThis")}</p>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {[...new Set(plan.hourly.flatMap((h) => h.reasons))].slice(0, 5).map((r) => (
                        <li key={r} className="rounded-full bg-paper px-2.5 py-1 text-xs font-medium text-ink">
                          {reasonText(lang, r)}
                        </li>
                      ))}
                    </ul>
                    <dl className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
                      <div className="rounded-xl bg-paper px-3 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t(lang, "coldestHour")}</dt>
                        <dd className="mt-0.5 font-bold">
                          {fmtLocalHour(plan.coldestHour.timeLocal)} · {Math.round(plan.coldestHour.apparentTemperature)}°
                        </dd>
                      </div>
                      <div className="rounded-xl bg-paper px-3 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t(lang, "highestRiskHour")}</dt>
                        <dd className="mt-0.5 font-bold">
                          {fmtLocalHour(plan.highestRiskHour.timeLocal)} · {plan.highestRiskHour.score}/100
                        </dd>
                      </div>
                      <div className="rounded-xl bg-paper px-3 py-2.5">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{t(lang, "overnightHours")}</dt>
                        <dd className="mt-0.5 font-bold">{plan.overnightHours} {lang === "hi" ? "घंटे" : plan.overnightHours === 1 ? "hour" : "hours"}</dd>
                      </div>
                    </dl>
                    <p className="mt-3 text-xs italic text-muted">{plan.disclaimer}</p>
                  </section>
                )}

                {/* Checklist */}
                {plan && selectedShift && (
                  <section className={cardCls} aria-label={t(lang, "preparationChecklist")}>
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{t(lang, "preparationChecklist")}</h2>
                    <ul className="mt-3 space-y-1.5">
                      {plan.checklist.map((item) => {
                        const key = `${selectedShift.shiftId}:${item.code}`;
                        const done = !!checklistDone[key];
                        return (
                          <li key={item.code}>
                            <button
                              type="button"
                              onClick={() => setChecklistDone((d) => ({ ...d, [key]: !d[key] }))}
                              aria-pressed={done}
                              className="flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors hover:bg-paper"
                            >
                              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${done ? "border-forest bg-forest text-white" : "border-line bg-white"}`}>
                                {done && <Check className="h-3.5 w-3.5" />}
                              </span>
                              <span className={done ? "text-muted line-through" : ""}>
                                {recommendationText(lang, item.code, item.text)}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}
              </div>

              {/* Recent alerts */}
              <section className={`${cardCls} mt-4`} aria-label={t(lang, "recentAlerts")}>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{t(lang, "recentAlerts")}</h2>
                  <button type="button" onClick={() => setView("alerts")} className="inline-flex items-center gap-1 text-sm font-semibold text-forest">
                    {t(lang, "navAlerts")} <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">{t(lang, "noNotifications")}</p>
                ) : (
                  <ul className="mt-3 divide-y divide-line">
                    {notifications.slice(0, 3).map((n) => (
                      <li key={n.notificationId} className="flex gap-3 py-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                          <BellRing className="h-4.5 w-4.5" />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold">{n.title}</span>
                          <span className="block text-sm text-muted">{n.message}</span>
                          <span className="block text-xs text-muted">{fmtDateTime(n.createdAt)} IST</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          ) : view === "plan" ? (
            <>
              <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{t(lang, "planTitle")}</h1>
              <p className="mb-6 mt-1 max-w-xl text-[15px] text-muted">{t(lang, "planSubtitle")}</p>

              <form onSubmit={handleCreateShift} className={cardCls}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="relative sm:col-span-2">
                    <label htmlFor="location" className={labelCls}>{t(lang, "location")}</label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
                      <input
                        id="location"
                        className={`${inputCls} pl-10`}
                        value={formQuery}
                        onChange={(e) => { setFormQuery(e.target.value); setGeoOpen(true); }}
                        onFocus={() => setGeoOpen(true)}
                        placeholder={t(lang, "searchLocation")}
                        autoComplete="off"
                      />
                    </div>
                    {geoOpen && formQuery.trim().length >= 2 && geoResults.length > 0 && (
                      <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-line bg-white shadow-lg">
                        {geoResults.map((r, i) => (
                          <li key={`${r.latitude}-${r.longitude}-${i}`}>
                            <button
                              type="button"
                              className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm hover:bg-paper"
                              onClick={() => {
                                setPickedLocation(r);
                                setFormQuery(`${r.name}${r.admin1 ? `, ${r.admin1}` : ""}`);
                                setGeoOpen(false);
                              }}
                            >
                              <MapPin className="h-4 w-4 text-forest-soft" />
                              <span className="font-medium">{r.name}</span>
                              <span className="text-muted">{[r.admin1, r.country].filter(Boolean).join(", ")}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PRESETS.map((p) => (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => { setPickedLocation(p); setFormQuery(`${p.name}${p.admin1 ? `, ${p.admin1}` : ""}`); setGeoOpen(false); }}
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                            pickedLocation.name === p.name ? "border-forest bg-forest text-white" : "border-line bg-white text-ink hover:border-forest-soft"
                          }`}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="workerName" className={labelCls}>{t(lang, "workerName")}</label>
                    <input id="workerName" className={inputCls} value={workerName} onChange={(e) => setWorkerName(e.target.value)} required />
                  </div>
                  <div>
                    <label htmlFor="occupation" className={labelCls}>{t(lang, "occupation")}</label>
                    <select id="occupation" className={inputCls} value={occupation} onChange={(e) => setOccupation(e.target.value)}>
                      {occupations.map((o) => (
                        <option key={o.en} value={o.en}>{lang === "hi" ? o.hi : o.en}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="buddyName" className={labelCls}>{t(lang, "buddyName")}</label>
                    <input id="buddyName" className={inputCls} value={buddyName} onChange={(e) => setBuddyName(e.target.value)} required maxLength={40} />
                    <p className="mt-1 text-xs text-muted">{t(lang, "buddyHint")}</p>
                  </div>
                  <div>
                    <label htmlFor="interval" className={labelCls}>{t(lang, "checkinInterval")}</label>
                    <select id="interval" className={inputCls} value={interval} onChange={(e) => setInterval(e.target.value)}>
                      {[30, 60, 90, 120].map((m) => (
                        <option key={m} value={m}>{m} {t(lang, "minutes")}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="date" className={labelCls}>{t(lang, "shiftDate")}</label>
                    <input id="date" type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="startTime" className={labelCls}>{t(lang, "startTime")}</label>
                      <input id="startTime" type="time" className={inputCls} value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
                    </div>
                    <div>
                      <label htmlFor="endTime" className={labelCls}>{t(lang, "endTime")}</label>
                      <input id="endTime" type="time" className={inputCls} value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy === "create"}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 font-semibold text-white disabled:opacity-60"
                >
                  <Flame className="h-4.5 w-4.5" />
                  {busy === "create" ? t(lang, "creating") : t(lang, "createShift")}
                </button>
              </form>

              {/* Shift selector + timeline */}
              {shifts.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-2" aria-label={t(lang, "chooseShift")}>
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted">{t(lang, "chooseShift")}:</span>
                  {shifts.map((s) => (
                    <button
                      key={s.shiftId}
                      type="button"
                      onClick={() => selectShift(s.shiftId)}
                      aria-pressed={selectedShift?.shiftId === s.shiftId}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        selectedShift?.shiftId === s.shiftId ? "border-forest bg-forest text-white" : "border-line bg-cream text-ink"
                      }`}
                    >
                      {fmtDateTime(s.startAt)} · {s.occupation}
                    </button>
                  ))}
                </div>
              )}

              {selectedShift && plan && (
                <section ref={timelineRef} className={`${cardCls} mt-4 scroll-mt-6`} aria-label={t(lang, "timelineTitle")}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold tracking-tight">{t(lang, "timelineTitle")}</h2>
                      <p className="text-sm text-muted">
                        {selectedShift.location.name} · {fmtDateTime(selectedShift.startAt)} → {fmtTime(selectedShift.endAt)} IST
                      </p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-sm font-bold ${bandStyles(plan.overallBand)}`}>
                      {bandText(lang, plan.overallBand)} · {plan.overallScore}/100
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{t(lang, "timelineSubtitle")}</p>

                  {plan.prepPeriods.length > 0 && (
                    <p className="mt-3 flex items-center gap-2 rounded-xl bg-amber-100 px-3.5 py-2.5 text-sm font-medium text-amber-900">
                      <Umbrella className="h-4 w-4 shrink-0" />
                      {lang === "hi" ? "ख़ास तैयारी का समय: " : "Extra preparation suggested: "}
                      {plan.prepPeriods.map((p) => `${fmtTime(p.from)} – ${fmtTime(p.to)}`).join(", ")}
                    </p>
                  )}

                  <ol className="mt-4 divide-y divide-line">
                    {plan.hourly.map((h) => {
                      const hourStart = new Date(h.at).getTime();
                      const dueHere = effectiveCheckins.filter((c) => {
                        const due = new Date(c.dueAt).getTime();
                        return due >= hourStart && due < hourStart + 3600000;
                      });
                      return (
                        <li key={h.at} className="flex gap-3 py-3.5 sm:gap-4">
                          <div className="w-[68px] shrink-0">
                            <p className="text-[15px] font-bold leading-tight">{fmtLocalHour(h.timeLocal)}</p>
                            <p className="text-[11px] text-muted">
                              {Math.round(h.temperature)}° · {lang === "hi" ? "महसूस" : "feels"} {Math.round(h.apparentTemperature)}°
                            </p>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${bandStyles(h.riskBand)}`}>
                                {bandText(lang, h.riskBand)} · {h.score}
                              </span>
                              <span className="text-xs text-muted">
                                {weatherCodeText(lang, h.weatherCode)} · {Math.round(h.windSpeed)} km/h · {Number(h.precipitation).toFixed(1)} mm
                              </span>
                              {dueHere.map((c) => (
                                <span key={c.checkInId} className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-[#22332b]">
                                  <BellRing className="h-3 w-3" />
                                  {t(lang, "checkinWith")} {c.buddyName} · {fmtTime(c.dueAt)}
                                </span>
                              ))}
                            </div>
                            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-paper" aria-hidden>
                              <div className={`h-full rounded-full ${bandBar(h.riskBand)}`} style={{ width: `${h.score}%` }} />
                            </div>
                            {h.reasons.length > 0 && (
                              <p className="mt-1.5 text-xs text-muted">
                                {h.reasons.map((r) => reasonText(lang, r)).join(" · ")}
                              </p>
                            )}
                            {h.recommendations.length > 0 && (
                              <ul className="mt-1 space-y-0.5">
                                {h.recommendations.slice(0, 3).map((r) => (
                                  <li key={r.code} className="flex items-start gap-1.5 text-xs text-ink">
                                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-soft" />
                                    {recommendationText(lang, r.code, r.text)}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                  <p className="mt-3 text-xs italic text-muted">{plan.disclaimer}</p>
                </section>
              )}
            </>
          ) : view === "checkins" ? (
            <>
              <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{t(lang, "navCheckins")}</h1>
              <p className="mb-6 mt-1 max-w-xl text-[15px] text-muted">{t(lang, "howEscalationText")}</p>

              {!selectedShift ? (
                <div className={cardCls}>
                  <p className="text-sm text-muted">{t(lang, "noShiftYet")}</p>
                  <button type="button" onClick={() => setView("plan")} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 font-semibold text-white">
                    <CalendarPlus className="h-4 w-4" /> {t(lang, "planShiftCta")}
                  </button>
                </div>
              ) : (
                <>
                  <section className={`${cardCls} ${nextCheckin?.eff === "Overdue" ? "border-red-400" : ""}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-muted">
                        {selectedShift.occupation} · {fmtDateTime(selectedShift.startAt)} → {fmtTime(selectedShift.endAt)}
                      </p>
                      {statusChip(selectedShift.status, lang)}
                    </div>
                    {selectedShift.status === "Scheduled" && (
                      <button
                        type="button"
                        onClick={handleStartShift}
                        disabled={busy === "start"}
                        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 font-semibold text-white disabled:opacity-60"
                      >
                        <CirclePlay className="h-4 w-4" /> {t(lang, "startShift")}
                      </button>
                    )}

                    {nextCheckin ? (
                      <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl bg-paper p-4">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-2xl font-bold text-amber-900">
                          {nextCheckin.buddyName.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-[180px] flex-1">
                          <p className="text-lg font-bold leading-tight">
                            {t(lang, "checkinWith")} {nextCheckin.buddyName}
                          </p>
                          <p className="text-sm text-muted">
                            {t(lang, "dueAt")} {fmtDateTime(nextCheckin.dueAt)} IST
                            {nextCheckin.eff === "Completed" ? "" : ` · ${t(lang, "checkinInterval")} ${selectedShift.checkinIntervalMinutes} ${t(lang, "minutes")}`}
                          </p>
                          {nextCheckin.eff === "Overdue" && (
                            <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-red-800">
                              <TimerOff className="h-4 w-4" /> {lang === "hi" ? `${nextCheckin.buddyName} को अलर्ट भेज दिया गया है (ऐप के अंदर)` : `${nextCheckin.buddyName} has been alerted in-app`}
                            </p>
                          )}
                        </div>
                        {statusChip(nextCheckin.eff, lang)}
                        <button
                          type="button"
                          onClick={() => handleComplete(nextCheckin)}
                          disabled={busy === `complete-${nextCheckin.checkInId}`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-base font-semibold text-white disabled:opacity-60 sm:w-auto"
                        >
                          <AlarmClockCheck className="h-5 w-5" />
                          {t(lang, "completeCheckin")}
                        </button>
                      </div>
                    ) : (
                      <p className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-900">
                        <ShieldCheck className="h-4 w-4" /> {t(lang, "stCompleted")} — {t(lang, "noCheckins") === "" ? "" : lang === "hi" ? "सभी चेक-इन पूरे हो गए" : "All check-ins completed"}
                      </p>
                    )}

                    {effectiveCheckins.length > 0 && (
                      <ol className="mt-5 divide-y divide-line">
                        {effectiveCheckins.map((c) => (
                          <li key={c.checkInId} className="flex flex-wrap items-center gap-3 py-3">
                            <span className={`flex h-9 w-9 items-center justify-center rounded-full ${c.eff === "Overdue" ? "bg-red-100 text-red-700" : c.eff === "Completed" ? "bg-emerald-100 text-emerald-800" : "bg-paper text-forest"}`}>
                              {c.eff === "Completed" ? <Check className="h-4.5 w-4.5" /> : c.eff === "Overdue" ? <TimerOff className="h-4.5 w-4.5" /> : <Clock className="h-4.5 w-4.5" />}
                            </span>
                            <span className="min-w-[170px] flex-1">
                              <span className="block text-sm font-semibold">
                                {t(lang, "dueAt")} {fmtDateTime(c.dueAt)} IST
                              </span>
                              <span className="block text-xs text-muted">
                                {t(lang, "buddy")}: {c.buddyName}
                                {c.completedAt ? ` · ${t(lang, "confirmedAt")} ${fmtTime(c.completedAt)}` : ""}
                                {c.escalatedAt ? ` · ${t(lang, "stOverdue")} ${fmtTime(c.escalatedAt)}` : ""}
                              </span>
                            </span>
                            {statusChip(c.eff, lang)}
                            {c.eff !== "Completed" && (
                              <button
                                type="button"
                                onClick={() => handleComplete(c)}
                                disabled={busy === `complete-${c.checkInId}`}
                                className="rounded-lg border border-forest px-3 py-1.5 text-sm font-semibold text-forest disabled:opacity-60"
                              >
                                {t(lang, "completeCheckin").split("—")[0].trim()}
                              </button>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <section className={cardCls}>
                      <h2 className="flex items-center gap-2 font-bold">
                        <TimerOff className="h-5 w-5 text-alert" /> {t(lang, "simulateOverdue")}
                      </h2>
                      <p className="mt-2 text-sm text-muted">{t(lang, "simulateHint")}</p>
                      <button
                        type="button"
                        onClick={handleSimulateOverdue}
                        disabled={busy === "overdue"}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-alert px-4 py-2.5 font-semibold text-white disabled:opacity-60"
                      >
                        <Siren className="h-4 w-4" />
                        {busy === "overdue" ? "…" : t(lang, "simulateOverdue")}
                      </button>
                    </section>
                    <section className={cardCls}>
                      <h2 className="flex items-center gap-2 font-bold">
                        <HeartHandshake className="h-5 w-5 text-forest-soft" /> {t(lang, "howEscalation")}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted">{t(lang, "howEscalationText")}</p>
                      <p className="mt-2 flex items-start gap-1.5 text-sm font-medium text-ink">
                        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-amber-warm" /> {t(lang, "inAppOnly")}
                      </p>
                    </section>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{t(lang, "navAlerts")}</h1>
                  <p className="mt-1 text-[15px] text-muted">{t(lang, "inAppOnly")}</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setLoading(true); loadAll(); }}
                  className="inline-flex items-center gap-2 rounded-xl border border-line bg-cream px-3.5 py-2 text-sm font-semibold text-forest"
                >
                  <RefreshCw className="h-4 w-4" /> {t(lang, "refresh")}
                </button>
              </div>

              {notifications.length === 0 ? (
                <div className={`${cardCls} flex items-center gap-3`}>
                  <Bell className="h-6 w-6 text-muted" />
                  <p className="text-sm text-muted">{t(lang, "noNotifications")}</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {notifications.map((n) => (
                    <li key={n.notificationId} className={`${cardCls} flex gap-3.5`}>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                        <BellRing className="h-5 w-5" />
                      </span>
                      <span>
                        <span className="block font-semibold">
                          {lang === "hi" && n.type === "OVERDUE_CHECKIN" && n.buddyName
                            ? `${n.buddyName} को अलर्ट: चेक-इन की पुष्टि नहीं हुई`
                            : n.title}
                        </span>
                        <span className="block text-sm text-muted">
                          {lang === "hi" && n.type === "OVERDUE_CHECKIN" && n.dueAt
                            ? `IST ${fmtTime(n.dueAt)} बजे का चेक-इन छूट गया है। यह अलर्ट ऐप के अंदर दिखाया गया है।`
                            : n.message}
                        </span>
                        <span className="mt-1 block text-xs text-muted">{fmtDateTime(n.createdAt)} IST</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {/* Footer note */}
          <footer className="mt-10 border-t border-line pt-4 text-xs leading-relaxed text-muted">
            <p>
              WarmShift runs locally on AWS open-source tooling: Lambda functions via AWS SAM (local API), DynamoDB Local
              for persistence, against the live Open-Meteo forecast. No AWS account or cloud deployment is used.{" "}
              <span className="inline-flex items-center gap-1">
                <Globe className="h-3.5 w-3.5" /> EN · हिंदी
              </span>
            </p>
            <button
              type="button"
              onClick={handleResetDemo}
              disabled={busy === "reset"}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-cream px-3 py-1.5 font-semibold text-forest lg:hidden"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {confirmReset ? t(lang, "confirmReset") : t(lang, "resetDemo")}
            </button>
            <span className="ml-2 inline-flex items-center gap-1 text-muted">
              <CalendarDays className="h-3.5 w-3.5" /> {t(lang, "demoMode")}
            </span>
            <User className="ml-2 hidden" aria-hidden />
          </footer>
        </div>
      </main>

      {/* ---------- Mobile bottom nav ---------- */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 backdrop-blur lg:hidden" aria-label="WarmShift">
        <div className="grid grid-cols-4">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setView(item.key)}
              aria-current={view === item.key ? "page" : undefined}
              className={`relative flex flex-col items-center gap-1 px-2 py-2.5 text-[11px] font-semibold ${
                view === item.key ? "text-forest" : "text-muted"
              }`}
            >
              {view === item.key && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-amber-500" />}
              {item.icon}
              {item.label}
              {item.key === "alerts" && notifications.length > 0 && (
                <span className="absolute right-1/2 top-1 translate-x-4 rounded-full bg-red-600 px-1.5 py-px text-[10px] font-bold text-white">
                  {notifications.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

const labelCls = "block text-sm font-semibold text-ink";

/**
 * The app reads the current time (greeting, default shift date, "current"
 * weather hour) and browser storage, so it is rendered inside a Suspense
 * boundary and streamed at request time rather than prerendered.
 */
export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-paper">
          <p className="text-sm font-medium text-muted">WarmShift · every shift deserves a safer start</p>
        </div>
      }
    >
      <WarmShiftApp />
    </Suspense>
  );
}
