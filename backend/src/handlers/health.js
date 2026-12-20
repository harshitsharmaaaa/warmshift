"use strict";
const { ok, wrap } = require("./http");

exports.handler = wrap(async () => {
  return ok({
    status: "healthy",
    service: "warmshift-backend",
    timestamp: new Date().toISOString(),
    runtime: process.env.AWS_EXECUTION_ENV || "local",
  });
});
