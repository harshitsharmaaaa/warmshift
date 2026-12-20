#!/usr/bin/env node
/**
 * Create WarmShift tables in DynamoDB Local (idempotent).
 * Runs on the host, so it uses http://localhost:8000 (SAM containers use
 * host.docker.internal:8000 via the template environment).
 */
import {
  DynamoDBClient,
  CreateTableCommand,
  DescribeTableCommand,
} from "@aws-sdk/client-dynamodb";

const endpoint = process.env.LOCAL_DYNAMODB_ENDPOINT || "http://localhost:8000";
const client = new DynamoDBClient({
  endpoint,
  region: "ap-south-1",
  credentials: { accessKeyId: "dummy", secretAccessKey: "dummy" },
});

const TABLES = [
  {
    TableName: "WarmShiftShifts",
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [
      { AttributeName: "workerId", AttributeType: "S" },
      { AttributeName: "shiftId", AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "workerId", KeyType: "HASH" },
      { AttributeName: "shiftId", KeyType: "RANGE" },
    ],
  },
  {
    TableName: "WarmShiftCheckins",
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [
      { AttributeName: "workerId", AttributeType: "S" },
      { AttributeName: "checkInId", AttributeType: "S" },
      { AttributeName: "shiftId", AttributeType: "S" },
      { AttributeName: "dueAt", AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "workerId", KeyType: "HASH" },
      { AttributeName: "checkInId", KeyType: "RANGE" },
    ],
    GlobalSecondaryIndexes: [
      {
        IndexName: "GSI1",
        KeySchema: [
          { AttributeName: "shiftId", KeyType: "HASH" },
          { AttributeName: "dueAt", KeyType: "RANGE" },
        ],
        Projection: { ProjectionType: "ALL" },
      },
    ],
  },
  {
    TableName: "WarmShiftNotifications",
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [
      { AttributeName: "workerId", AttributeType: "S" },
      { AttributeName: "notificationId", AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "workerId", KeyType: "HASH" },
      { AttributeName: "notificationId", KeyType: "RANGE" },
    ],
  },
];

async function waitActive(tableName) {
  for (let i = 0; i < 30; i++) {
    const desc = await client.send(new DescribeTableCommand({ TableName: tableName }));
    if (desc.Table?.TableStatus === "ACTIVE") return;
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Table ${tableName} did not become ACTIVE in time`);
}

for (const t of TABLES) {
  try {
    await client.send(new DescribeTableCommand({ TableName: t.TableName }));
    console.log(`exists: ${t.TableName}`);
  } catch (err) {
    if (err.name !== "ResourceNotFoundException") throw err;
    await client.send(new CreateTableCommand(t));
    console.log(`created: ${t.TableName}`);
  }
  await waitActive(t.TableName);
}
console.log("DynamoDB Local setup complete:", endpoint);
