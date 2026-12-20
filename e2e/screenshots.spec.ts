import { expect, test } from "@playwright/test";
import * as fs from "node:fs";

const API = process.env.API_BASE || "http://localhost:3000";
const OUT = "docs/screenshots";

test("capture README screenshots from the seeded demo", async ({ page }) => {
  fs.mkdirSync(OUT, { recursive: true });

  // Deterministic pristine demo state (retry: first Lambda invocation can be slow)
  let ok = false;
  for (let attempt = 0; attempt < 3 && !ok; attempt++) {
    const res = await fetch(`${API}/api/demo/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    ok = res.ok;
    if (!ok) await new Promise((r) => setTimeout(r, 3000));
  }
  expect(ok).toBeTruthy();

  await page.goto("/");
  await expect(page.getByText("Cold-weather planning signal")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/01-dashboard-desktop.png` });

  await page.getByRole("button", { name: "Plan shift" }).first().click();
  await expect(page.getByText("Your shift timeline")).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1200);
  await page.getByText("Your shift timeline").scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/02-timeline-desktop.png` });

  await page.getByRole("button", { name: "Check-ins" }).first().click();
  await expect(page.getByRole("heading", { name: "How buddy alerts work" })).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/03-checkins-desktop.png` });

  await page.getByRole("button", { name: "Alerts" }).first().click();
  await expect(page.getByText(/has not heard from the worker/).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/04-alerts-desktop.png` });

  // Mobile views
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Dashboard" }).first().click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/05-dashboard-mobile.png` });

  await page.getByRole("button", { name: "Check-ins" }).first().click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${OUT}/06-checkins-mobile.png` });
});
