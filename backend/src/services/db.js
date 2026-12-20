"use strict";

/**
 * DynamoDB access layer.
 *
 * Uses only `@aws-sdk/client-dynamodb` (guaranteed inside the Lambda
 * nodejs22 runtime image) plus tiny local marshalling helpers, so SAM-local
 * containers never need extra npm packages installed into the function.
 *
 * Locally (DynamoDB Local) `DYNAMODB_ENDPOINT` points at a local endpoint and
 * alphanumeric dummy credentials are used. When the variable is unset/`none`
 * the client talks to real AWS DynamoDB with the runtime's credentials —
 * that mode is for a future cloud deployment and is NOT used in this project.
 */

const {
  DynamoDBClient,
  PutItemCommand,
  GetItemCommand,
  QueryCommand,
  UpdateItemCommand,
  DeleteItemCommand,
} = require("@aws-sdk/client-dynamodb");

const TABLES = {
  shifts: process.env.SHIFTS_TABLE || "WarmShiftShifts",
  checkins: process.env.CHECKINS_TABLE || "WarmShiftCheckins",
  notifications: process.env.NOTIFICATIONS_TABLE || "WarmShiftNotifications",
};

let client = null;

function getClient() {
  if (client) return client;
  const endpoint = process.env.DYNAMODB_ENDPOINT;
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "ap-south-1";
  if (endpoint && endpoint !== "none") {
    // Local mode: force the region the local tables were created in.
    // (SAM local may inject a different AWS_REGION into containers, and
    // DynamoDB Local without -sharedDb partitions databases by region.)
    client = new DynamoDBClient({
      endpoint,
      region: process.env.DYNAMODB_LOCAL_REGION || "ap-south-1",
      credentials: { accessKeyId: "dummy", secretAccessKey: "dummy" },
    });
  } else {
    client = new DynamoDBClient({ region });
  }
  return client;
}

// --- Minimal AttributeValue marshalling (string/number/bool/null/list/map) ---

function toAV(value) {
  if (value === null || value === undefined) return { NULL: true };
  if (typeof value === "string") return { S: value };
  if (typeof value === "number") return { N: String(value) };
  if (typeof value === "boolean") return { BOOL: value };
  if (Array.isArray(value)) return { L: value.map(toAV) };
  if (typeof value === "object") return { M: marshalItem(value) };
  return { S: String(value) };
}

function marshalItem(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = toAV(v);
  }
  return out;
}

function fromAV(av) {
  if (!av) return undefined;
  if ("S" in av) return av.S;
  if ("N" in av) return Number(av.N);
  if ("BOOL" in av) return av.BOOL;
  if ("NULL" in av) return null;
  if ("L" in av) return av.L.map(fromAV);
  if ("M" in av) return unmarshalItem(av.M);
  return undefined;
}

function unmarshalItem(item) {
  if (!item) return null;
  const out = {};
  for (const [k, v] of Object.entries(item)) out[k] = fromAV(v);
  return out;
}

// --- Generic operations ---

async function putItem(table, item, conditionExpression, ExpressionAttributeNames) {
  const cmd = new PutItemCommand({
    TableName: table,
    Item: marshalItem(item),
    ...(conditionExpression
      ? {
          ConditionExpression: conditionExpression,
          ...(ExpressionAttributeNames ? { ExpressionAttributeNames } : {}),
        }
      : {}),
  });
  await getClient().send(cmd);
}

async function getItemByKey(table, key) {
  const res = await getClient().send(
    new GetItemCommand({ TableName: table, Key: marshalItem(key) })
  );
  return res.Item ? unmarshalItem(res.Item) : null;
}

async function queryByKey(table, keyName, keyValue, indexName) {
  const res = await getClient().send(
    new QueryCommand({
      TableName: table,
      ...(indexName ? { IndexName: indexName } : {}),
      KeyConditionExpression: "#k = :v",
      ExpressionAttributeNames: { "#k": keyName },
      ExpressionAttributeValues: { ":v": { S: keyValue } },
    })
  );
  return (res.Items || []).map(unmarshalItem);
}

async function updateFields(table, key, updates, conditionExpression) {
  const names = {};
  const values = {};
  const sets = [];
  Object.entries(updates).forEach(([field, val], i) => {
    names[`#f${i}`] = field;
    values[`:v${i}`] = toAV(val);
    sets.push(`#f${i} = :v${i}`);
  });
  const res = await getClient().send(
    new UpdateItemCommand({
      TableName: table,
      Key: marshalItem(key),
      UpdateExpression: `SET ${sets.join(", ")}`,
      ConditionExpression: conditionExpression,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    })
  );
  return unmarshalItem(res.Attributes);
}

async function deleteByKey(table, key) {
  await getClient().send(new DeleteItemCommand({ TableName: table, Key: marshalItem(key) }));
}

module.exports = {
  TABLES,
  getClient,
  marshalItem,
  unmarshalItem,
  putItem,
  getItemByKey,
  queryByKey,
  updateFields,
  deleteByKey,
};
