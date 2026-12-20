"use strict";
const { ok, wrap, parseBody, workerIdOf } = require("./http");
const { resetDemo, createDemoOverdue } = require("../services/demo");

exports.resetDemo = wrap(async (event) => {
  const body = parseBody(event);
  const result = await resetDemo(workerIdOf(event, body));
  return ok(result);
});

exports.createDemoOverdue = wrap(async (event) => {
  const body = parseBody(event);
  const result = await createDemoOverdue(workerIdOf(event, body));
  return ok(result);
});
