"use strict";

/**
 * WarmShift cold-weather planning engine (deterministic, no AI).
 *
 * Produces a product-level planning score (0-100) per forecast hour and for
 * the whole shift. This is a planning heuristic designed for this product —
 * it is NOT a medical exposure threshold and NOT an official IMD warning.
 *
 * Score components (weights sum to 100):
 *   - Cold stress (apparent temperature): 45 pts, linear from 20C (0) to 0C (45)
 *   - Wind:                              20 pts, linear 0 -> 40 km/h
 *   - Precipitation:                     15 pts, linear 0 -> 5 mm/h
 *   - Overnight / early-morning work:    12 pts (22:00-05:59), 8 pts (06:00-06:59), 4 pts (19:00-21:59)
 *   - Exposure duration:                  8 pts (>=10h), 6 (>=8h), 4 (>=6h), 2 (>=4h)
 *
 * Bands:  Low 0-24 | Watch 25-44 | Elevated 45-64 | High 65-100
 */

const BANDS = [
  { min: 65, band: "High" },
  { min: 45, band: "Elevated" },
  { min: 25, band: "Watch" },
  { min: 0, band: "Low" },
];

function bandForScore(score) {
  for (const b of BANDS) if (score >= b.min) return b.band;
  return "Low";
}

function clamp01(n) {
  return Math.min(1, Math.max(0, n));
}

function localHourOf(isoLocal) {
  // isoLocal like "2026-12-21T05:00" (wall time in the forecast timezone)
  const h = Number(String(isoLocal).slice(11, 13));
  return Number.isFinite(h) ? h : 12;
}

function isOvernightHour(hour) {
  return hour >= 22 || hour <= 5;
}

function durationPoints(shiftHours) {
  if (shiftHours >= 10) return 8;
  if (shiftHours >= 8) return 6;
  if (shiftHours >= 6) return 4;
  if (shiftHours >= 4) return 2;
  return 0;
}

function timeOfDayPoints(hour) {
  if (isOvernightHour(hour)) return 12;
  if (hour === 6) return 8;
  if (hour >= 19 && hour <= 21) return 4;
  return 0;
}

/**
 * Score one forecast hour.
 * @param {{apparentTemperature:number, windSpeed:number, precipitation:number, timeLocal:string}} hour
 * @param {{shiftHours:number}} ctx
 * @returns {{score:number, band:string, components:object, reasons:string[]}}
 */
function scoreHour(hour, ctx = {}) {
  const apparent = Number(hour.apparentTemperature);
  const wind = Number(hour.windSpeed) || 0;
  const precip = Number(hour.precipitation) || 0;
  const shiftHours = Number(ctx.shiftHours) || 0;
  const localHour = localHourOf(hour.timeLocal);

  const components = {
    cold: Math.round(clamp01((20 - apparent) / 20) * 45),
    wind: Math.round(clamp01(wind / 40) * 20),
    precipitation: Math.round(clamp01(precip / 5) * 15),
    timeOfDay: timeOfDayPoints(localHour),
    duration: durationPoints(shiftHours),
  };
  const score = Math.min(
    100,
    components.cold + components.wind + components.precipitation + components.timeOfDay + components.duration
  );

  const reasons = [];
  if (components.cold >= 25) reasons.push("very_cold_feels_like");
  else if (components.cold >= 12) reasons.push("cold_feels_like");
  if (components.wind >= 10) reasons.push("strong_wind");
  else if (components.wind >= 5) reasons.push("breezy");
  if (components.precipitation >= 8) reasons.push("rain_expected");
  else if (components.precipitation >= 3) reasons.push("light_rain_possible");
  if (isOvernightHour(localHour)) reasons.push("overnight_hours");
  if (components.duration >= 6) reasons.push("long_exposure");

  return { score, band: bandForScore(score), components, reasons };
}

/**
 * Combine hourly scores into a whole-shift score:
 * half peak stress, half average stress (documented heuristic).
 */
function combineShiftScore(hourlyScores) {
  if (!hourlyScores.length) return 0;
  const max = Math.max(...hourlyScores);
  const mean = hourlyScores.reduce((a, b) => a + b, 0) / hourlyScores.length;
  return Math.round(0.5 * max + 0.5 * mean);
}

module.exports = { bandForScore, scoreHour, combineShiftScore, isOvernightHour, localHourOf, BANDS };
