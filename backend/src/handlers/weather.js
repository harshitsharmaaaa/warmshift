"use strict";
const { ok, wrap, HttpError } = require("./http");
const { fetchForecast, searchLocations } = require("../services/weather");

function parseLatLon(query = {}) {
  const lat = Number(query.latitude);
  const lon = Number(query.longitude);
  if (query.latitude === undefined || query.longitude === undefined || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new HttpError(400, "latitude and longitude query parameters are required numbers", "VALIDATION_ERROR");
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    throw new HttpError(400, "latitude/longitude out of range", "VALIDATION_ERROR");
  }
  return { lat, lon };
}

exports.getWeather = wrap(async (event) => {
  const q = event.queryStringParameters || {};
  const { lat, lon } = parseLatLon(q);
  const days = Math.min(7, Math.max(1, parseInt(q.forecastDays || "7", 10) || 7));
  const forecast = await fetchForecast({ latitude: lat, longitude: lon, forecastDays: days });
  return ok(forecast);
});

exports.searchLocations = wrap(async (event) => {
  const q = ((event.queryStringParameters || {}).q || "").trim();
  if (q.length < 2) throw new HttpError(400, "Query parameter q must be at least 2 characters", "VALIDATION_ERROR");
  const results = await searchLocations(q);
  return ok({ query: q, results });
});
