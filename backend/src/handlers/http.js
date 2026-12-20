"use strict";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, X-Worker-Id, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
};

class HttpError extends Error {
  constructor(statusCode, message, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || "ERROR";
  }
}

function envelope(statusCode, payload) {
  return { statusCode, headers: CORS, body: JSON.stringify(payload) };
}

function ok(data, statusCode = 200) {
  return envelope(statusCode, { ok: true, data });
}

function fail(err) {
  const statusCode = err.statusCode || (err.code === "INVALID_SHIFT_WINDOW" ? 422 : 500);
  return envelope(statusCode, {
    ok: false,
    error: { code: err.code || "INTERNAL_ERROR", message: err.message || "Unexpected error" },
  });
}

function parseBody(event) {
  if (!event || !event.body) return {};
  try {
    return JSON.parse(event.body);
  } catch {
    throw new HttpError(400, "Request body must be valid JSON", "INVALID_JSON");
  }
}

function workerIdOf(event, body) {
  const headers = (event && event.headers) || {};
  const header = headers["x-worker-id"] || headers["X-Worker-Id"];
  const fromQuery = event && event.queryStringParameters && event.queryStringParameters.workerId;
  return (body && body.workerId) || fromQuery || header || process.env.DEMO_WORKER_ID || "demo-worker";
}

function requireFields(body, fields) {
  for (const f of fields) {
    if (body[f] === undefined || body[f] === null || body[f] === "") {
      throw new HttpError(400, `Missing required field: ${f}`, "VALIDATION_ERROR");
    }
  }
}

/** Wrap an async handler with uniform error handling. */
function wrap(handler) {
  return async (event) => {
    try {
      return await handler(event);
    } catch (err) {
      if (process.env.WARMSHIFT_DEBUG) console.error(err);
      return fail(err);
    }
  };
}

module.exports = { CORS, HttpError, envelope, ok, fail, parseBody, workerIdOf, requireFields, wrap };
