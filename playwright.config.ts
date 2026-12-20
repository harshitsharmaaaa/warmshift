import { defineConfig } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3001";

/**
 * Assumes the local stack is already running:
 *   DynamoDB Local (8000) + SAM local API (3000) + Next dev (3001)
 * Start everything with `pnpm dev`, then run `pnpm test:e2e`.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 180_000,
  workers: 1,
  fullyParallel: false,
  reporter: [["list"]],
  use: {
    baseURL,
    viewport: { width: 1280, height: 800 },
  },
  projects: [
    {
      name: "e2e",
      testMatch: /app\.spec\.ts$/,
      use: { browserName: "chromium" },
    },
    {
      name: "screenshots",
      testMatch: /screenshots\.spec\.ts$/,
      use: { browserName: "chromium" },
    },
    {
      name: "demo-video",
      testMatch: /demo-video\.spec\.ts$/,
      use: { browserName: "chromium", video: "on" },
    },
    {
      name: "aws-segment",
      testMatch: /aws-segment\.spec\.ts$/,
      use: { browserName: "chromium", video: "on" },
    },
  ],
});
