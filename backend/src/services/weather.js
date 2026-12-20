"use strict";

/**
 * Open-Meteo integration. Live calls only — no fabricated readings.
 * If the API is unreachable the error propagates and the UI shows an
 * honest error / last-updated state (see frontend).
 */

function offsetStringFromSeconds(totalSeconds) {
  const sign = totalSeconds < 0 ? "-" : "+";
  const abs = Math.abs(totalSeconds);
  const hh = String(Math.floor(abs / 3600)).padStart(2, "0");
  const mm = String(Math.floor((abs % 3600) / 60)).padStart(2, "0");
  return `${sign}${hh}:${mm}`;
}

async function fetchForecast({ latitude, longitude, forecastDays = 7 }) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    hourly: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,precipitation,weather_code",
    timezone: "Asia/Kolkata",
    forecast_days: String(forecastDays),
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) {
    const err = new Error(`Open-Meteo forecast request failed (HTTP ${res.status})`);
    err.code = "WEATHER_UNAVAILABLE";
    err.statusCode = 502;
    throw err;
  }
  const data = await res.json();
  const offset = offsetStringFromSeconds(data.utc_offset_seconds ?? 19800);
  const h = data.hourly;
  return {
    timezone: data.timezone,
    utcOffsetSeconds: data.utc_offset_seconds,
    fetchedAt: new Date().toISOString(),
    location: { latitude: data.latitude, longitude: data.longitude, elevation: data.elevation },
    hourly: h.time.map((timeLocal, i) => ({
      timeLocal,
      at: `${timeLocal}:00${offset}`,
      temperature: h.temperature_2m?.[i],
      apparentTemperature: h.apparent_temperature?.[i],
      humidity: h.relative_humidity_2m?.[i],
      windSpeed: h.wind_speed_10m?.[i],
      precipitation: h.precipitation?.[i],
      weatherCode: h.weather_code?.[i],
    })),
  };
}

async function searchLocations(query) {
  const params = new URLSearchParams({
    name: query,
    count: "6",
    language: "en",
    format: "json",
  });
  const url = `https://geocoding-api.open-meteo.com/v1/search?${params}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    const err = new Error(`Open-Meteo geocoding request failed (HTTP ${res.status})`);
    err.code = "GEOCODE_UNAVAILABLE";
    err.statusCode = 502;
    throw err;
  }
  const data = await res.json();
  return (data.results || []).map((r) => ({
    id: r.id,
    name: r.name,
    admin1: r.admin1 || null,
    country: r.country || null,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone || "Asia/Kolkata",
  }));
}

module.exports = { fetchForecast, searchLocations, offsetStringFromSeconds };
