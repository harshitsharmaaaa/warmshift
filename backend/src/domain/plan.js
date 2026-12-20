"use strict";

/**
 * Shift-plan generation:Pure aggregation of forecast hours over a shift window.
 * Kept free of IO so it can be unit-tested deterministically.
 */

const { scoreHour, combineShiftScore, bandForScore, isOvernightHour, localHourOf } = require("./risk");

const RECOMMENDATION_TEXT = {
  insulating_layers: "Wear insulating layers you can add or remove through the shift.",
  wind_resistant_layers: "Choose wind-resistant outer layers — the wind will cut through thin clothing.",
  keep_clothing_dry: "Keep clothing as dry as possible; carry a dry spare layer if you can.",
  hand_head_protection: "Use suitable hand and head protection (gloves, cap or muffler).",
  warmup_breaks: "Plan short warm-up breaks in shelter during the coldest hours.",
  sheltered_break_spot: "Identify a sheltered or indoor spot for warm-up breaks before you start.",
  check_official_warnings: "Check official weather warnings (such as IMD) before and during the shift.",
  reflective_visibility: "Use reflective items or a light so vehicles can see you in low light.",
  hot_drink_and_food: "Carry a warm drink and food to keep energy up during the shift.",
};

function recommendationsForHour(scored, hour) {
  const codes = [];
  const apparent = Number(hour.apparentTemperature);
  const wind = Number(hour.windSpeed) || 0;
  const precip = Number(hour.precipitation) || 0;
  if (apparent <= 12) codes.push("insulating_layers");
  if (wind >= 15) codes.push("wind_resistant_layers");
  if (precip > 0) codes.push("keep_clothing_dry");
  if (apparent <= 8) codes.push("hand_head_protection");
  if (scored.score >= 45) codes.push("warmup_breaks");
  if (wind >= 20) codes.push("sheltered_break_spot");
  if (scored.band === "High") codes.push("check_official_warnings");
  return [...new Set(codes)];
}

function checklistForShift({ hourly, overallBand, overnightHours, durationHours }) {
  const codes = new Set();
  const minApparent = Math.min(...hourly.map((h) => Number(h.apparentTemperature)));
  const maxWind = Math.max(...hourly.map((h) => Number(h.windSpeed) || 0));
  const anyPrecip = hourly.some((h) => (Number(h.precipitation) || 0) > 0);

  if (minApparent <= 12) codes.add("insulating_layers");
  if (maxWind >= 15) codes.add("wind_resistant_layers");
  if (anyPrecip) codes.add("keep_clothing_dry");
  if (minApparent <= 8) codes.add("hand_head_protection");
  if (overallBand === "Elevated" || overallBand === "High" || durationHours >= 6) codes.add("warmup_breaks");
  if (maxWind >= 20) codes.add("sheltered_break_spot");
  if (overallBand !== "Low") codes.add("check_official_warnings");
  if (overnightHours > 0) codes.add("reflective_visibility");
  if (minApparent <= 10) codes.add("hot_drink_and_food");
  codes.add("sheltered_break_spot"); // always worth knowing a warm-up spot

  return [...codes].map((code) => ({ code, text: RECOMMENDATION_TEXT[code] }));
}

/**
 * @param {{startAt:string, endAt:string}} shift  ISO instants (with offset)
 * @param {{fetchedAt:string, timezone:string, hourly:Array<object>}} forecast
 *        hourly entries carry `at` (ISO instant) and `timeLocal` (wall time)
 */
function buildShiftPlan(shift, forecast) {
  const start = new Date(shift.startAt).getTime();
  const end = new Date(shift.endAt).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    const err = new Error("Invalid shift window");
    err.code = "INVALID_SHIFT_WINDOW";
    throw err;
  }
  const durationHours = (end - start) / 3600000;

  const overlapping = (forecast.hourly || []).filter((h) => {
    const t = new Date(h.at).getTime();
    return Number.isFinite(t) && t >= start && t < end;
  });

  if (overlapping.length === 0) {
    const err = new Error(
      "No forecast hours cover this shift window. Choose a shift within the next 7 days."
    );
    err.code = "NO_FORECAST_COVERAGE";
    err.statusCode = 422;
    throw err;
  }

  const hourly = overlapping.map((h) => {
    const scored = scoreHour(h, { shiftHours: durationHours });
    return {
      at: h.at,
      timeLocal: h.timeLocal,
      temperature: h.temperature,
      apparentTemperature: h.apparentTemperature,
      humidity: h.humidity,
      windSpeed: h.windSpeed,
      precipitation: h.precipitation,
      weatherCode: h.weatherCode,
      score: scored.score,
      riskBand: scored.band,
      reasons: scored.reasons,
      recommendations: recommendationsForHour(scored, h).map((code) => ({
        code,
        text: RECOMMENDATION_TEXT[code],
      })),
    };
  });

  const overallScore = combineShiftScore(hourly.map((h) => h.score));
  const overallBand = bandForScore(overallScore);

  const coldestHour = [...hourly].sort(
    (a, b) => a.apparentTemperature - b.apparentTemperature
  )[0];
  const highestRiskHour = [...hourly].sort((a, b) => b.score - a.score)[0];
  const overnightHours = hourly.filter((h) => isOvernightHour(localHourOf(h.timeLocal))).length;

  // Contiguous periods where extra preparation is suggested (score >= 45)
  const prepPeriods = [];
  let current = null;
  for (const h of hourly) {
    if (h.score >= 45) {
      if (!current) current = { from: h.at, to: h.at, peakScore: h.score };
      else {
        current.to = h.at;
        current.peakScore = Math.max(current.peakScore, h.score);
      }
    } else if (current) {
      prepPeriods.push(current);
      current = null;
    }
  }
  if (current) prepPeriods.push(current);

  return {
    generatedAt: new Date().toISOString(),
    timezone: forecast.timezone,
    forecastFetchedAt: forecast.fetchedAt,
    source: "Open-Meteo",
    overallScore,
    overallBand,
    durationHours: Math.round(durationHours * 10) / 10,
    coldestHour: {
      at: coldestHour.at,
      timeLocal: coldestHour.timeLocal,
      apparentTemperature: coldestHour.apparentTemperature,
    },
    highestRiskHour: {
      at: highestRiskHour.at,
      timeLocal: highestRiskHour.timeLocal,
      score: highestRiskHour.score,
      riskBand: highestRiskHour.riskBand,
    },
    overnightHours,
    prepPeriods,
    hourly,
    checklist: checklistForShift({ hourly: overlapping, overallBand, overnightHours, durationHours }),
    disclaimer:
      "Planning indicator only — a product heuristic, not an official IMD warning or medical assessment.",
  };
}

module.exports = { buildShiftPlan, RECOMMENDATION_TEXT };
