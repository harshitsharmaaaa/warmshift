import { expect, test } from "@playwright/test";

const API = process.env.API_BASE || "http://localhost:3000";

async function caption(page: import("@playwright/test").Page, text: string) {
  await page.evaluate((msg) => {
    let el = document.getElementById("ws-caption") as HTMLDivElement | null;
    if (!el) {
      el = document.createElement("div");
      el.id = "ws-caption";
      el.style.cssText =
        "position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:9999;max-width:760px;width:92%;background:rgba(23,63,49,0.94);color:#fff;font:500 17px/1.45 system-ui,sans-serif;padding:12px 18px;border-radius:14px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,0.35)";
      document.body.appendChild(el);
    }
    el.textContent = msg;
  }, text);
}

/**
 * Recorded walkthrough (project: demo-video, video on).
 * Run: pnpm exec playwright test --project=demo-video
 * Output: test-results/.../video.webm (then muxed to artifacts/demo-warmshift.mp4)
 */
async function resetDemoWithRetry(): Promise<void> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(`${API}/api/demo/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (res.ok) return;
    if (attempt === 3) throw new Error(`Demo reset failed: HTTP ${res.status} ${await res.text()}`);
    await new Promise((r) => setTimeout(r, 3000));
  }
}

test("WarmShift demo walkthrough", async ({ page }) => {
  await resetDemoWithRetry();

  await page.goto("/");
  await caption(
    page,
    "WarmShift — a cold-weather shift companion for India's outdoor workforce. Every shift deserves a safer start."
  );
  await expect(page.getByText("Cold-weather planning signal")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(7500);

  await caption(
    page,
    "Demo Rider in Jaipur: live temperature and feels-like, the upcoming 4:30 AM shift, and the next buddy check-in."
  );
  await page.waitForTimeout(7500);

  await caption(
    page,
    "The planning signal explains itself: coldest hour, highest-risk hour, overnight hours — from a transparent scoring model, not AI guessing."
  );
  await page.locator("text=Cold-weather planning signal").scrollIntoViewIfNeeded();
  await page.waitForTimeout(7500);

  await page.getByRole("button", { name: "Plan shift" }).first().click();
  await caption(
    page,
    "Plan a shift in seconds: location, occupation, time, check-in interval, and a trusted buddy's first name."
  );
  await page.locator("#buddyName").fill("Amit");
  await page.locator("#occupation").selectOption("Security guard");
  await page.waitForTimeout(3500);

  await caption(
    page,
    "WarmShift fetches the live Open-Meteo forecast and builds an hour-by-hour timeline with risk levels and practical advice."
  );
  await page.getByRole("button", { name: /Create shift/ }).click();
  await expect(page.getByText("Your shift timeline")).toBeVisible({ timeout: 30_000 });
  await page.getByText("Your shift timeline").scrollIntoViewIfNeeded();
  await page.waitForTimeout(8000);

  await page.getByRole("button", { name: "Check-ins" }).first().click();
  await caption(
    page,
    "Buddy check-ins: confirm you're OK at each scheduled time. Miss one beyond the grace period…"
  );
  await page.waitForTimeout(6500);

  await page.getByRole("button", { name: "Simulate a missed check-in" }).click();
  await expect(page.getByText(/Overdue/).first()).toBeVisible({ timeout: 20_000 });
  await caption(
    page,
    "…and it is marked overdue and escalated. The processor runs in AWS Lambda locally, with DynamoDB Local storing everything."
  );
  await page.waitForTimeout(7500);

  await page.getByRole("button", { name: "Alerts" }).first().click();
  await caption(
    page,
    "Your buddy sees an in-app alert. Honestly in-app only in this version — no fake SMS or WhatsApp claims."
  );
  await expect(page.getByText(/has not heard from the worker/).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(6500);

  await page.getByRole("button", { name: "हिंदी" }).click();
  await caption(page, "And the full worker experience is available in Hindi, too.");
  await page.waitForTimeout(6500);
  await page.getByRole("button", { name: "EN", exact: true }).click();

  await caption(
    page,
    "Built with AWS SAM local Lambda, local API Gateway, DynamoDB Local and live Open-Meteo weather. WarmShift — every shift deserves a safer start."
  );
  await page.getByRole("button", { name: "Dashboard" }).first().click();
  await page.waitForTimeout(7500);
});
