"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { bandForScore, scoreHour, combineShiftScore } = require("../../backend/src/domain/risk");

test("band boundaries are exact", () => {
  assert.equal(bandForScore(0), "Low");
  assert.equal(bandForScore(24), "Low");
  assert.equal(bandForScore(25), "Watch");
  assert.equal(bandForScore(44), "Watch");
  assert.equal(bandForScore(45), "Elevated");
  assert.equal(bandForScore(64), "Elevated");
  assert.equal(bandForScore(65), "High");
  assert.equal(bandForScore(100), "High");
});

test("warm midday hour scores near zero", () => {
  const r = scoreHour(
    { apparentTemperature: 24, windSpeed: 3, precipitation: 0, timeLocal: "2026-12-21T13:00" },
    { shiftHours: 2 }
  );
  assert.ok(r.score <= 5, `expected low score, got ${r.score}`);
  assert.equal(r.band, "Low");
});

test("cold, windy, rainy overnight hour on a long shift scores High", () => {
  const r = scoreHour(
    { apparentTemperature: 2, windSpeed: 30, precipitation: 4, timeLocal: "2026-12-21T04:00" },
    { shiftHours: 8 }
  );
  assert.equal(r.band, "High");
  assert.ok(r.score >= 65, `score ${r.score}`);
  assert.ok(r.reasons.includes("very_cold_feels_like"));
  assert.ok(r.reasons.includes("strong_wind"));
  assert.ok(r.reasons.includes("rain_expected"));
  assert.ok(r.reasons.includes("overnight_hours"));
  assert.ok(r.reasons.includes("long_exposure"));
});

test("score is monotonic in apparent temperature", () => {
  const base = { windSpeed: 10, precipitation: 0, timeLocal: "2026-12-21T08:00" };
  const warm = scoreHour({ ...base, apparentTemperature: 18 }, { shiftHours: 4 }).score;
  const cold = scoreHour({ ...base, apparentTemperature: 8 }, { shiftHours: 4 }).score;
  const colder = scoreHour({ ...base, apparentTemperature: -2 }, { shiftHours: 4 }).score;
  assert.ok(cold > warm && colder > cold, `${warm} < ${cold} < ${colder}`);
});

test("overnight hours score higher than midday, all else equal", () => {
  const common = { apparentTemperature: 10, windSpeed: 5, precipitation: 0 };
  const night = scoreHour({ ...common, timeLocal: "2026-12-21T03:00" }, { shiftHours: 4 }).score;
  const noon = scoreHour({ ...common, timeLocal: "2026-12-21T12:00" }, { shiftHours: 4 }).score;
  assert.ok(night > noon, `${night} > ${noon}`);
});

test("combineShiftScore = average of peak and mean", () => {
  assert.equal(combineShiftScore([40, 60]), 55); // 0.5*60 (peak) + 0.5*50 (mean)
  assert.equal(combineShiftScore([80]), 80);
  assert.equal(combineShiftScore([]), 0);
});
