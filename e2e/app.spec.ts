import { expect, test } from "@playwright/test";

/**
 * Full worker journey against the running local stack.
 * Mutates demo data; run `pnpm db:seed` afterwards to restore the pristine demo.
 */
test.describe.serial("WarmShift worker journey", () => {
  test("dashboard, check-in, overdue escalation, planning, Hindi", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Cold-weather planning signal")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Jaipur")).toBeVisible();
    await expect(page.getByText("Live · Open-Meteo")).toBeVisible();

    // Buddy check-in view (seeded demo has a deterministic overdue scenario)
    await page.getByRole("button", { name: "Check-ins" }).first().click();
    await expect(page.getByRole("heading", { name: "How buddy alerts work" })).toBeVisible();
    const completeBtn = page.getByRole("button", { name: /confirm check-in/i }).first();
    await expect(completeBtn).toBeVisible({ timeout: 15_000 });
    await completeBtn.click();
    await expect(page.getByText("Check-in confirmed")).toBeVisible({ timeout: 15_000 });

    // Simulate a missed check-in -> overdue escalation in-app
    await page.getByRole("button", { name: "Simulate a missed check-in" }).click();
    await expect(page.getByText("Overdue check-in created")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Overdue").first()).toBeVisible();

    // Notification inbox
    await page.getByRole("button", { name: "Alerts" }).first().click();
    await expect(page.getByText(/has not heard from the worker/).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("main").getByText(/No SMS, WhatsApp or email is sent/i)).toBeVisible();

    // Create a new shift with a different buddy
    await page.getByRole("button", { name: "Plan shift" }).first().click();
    await page.locator("#buddyName").fill("Rahul");
    await page.locator("#occupation").selectOption("Security guard");
    await page.getByRole("button", { name: /Create shift & build plan/ }).click();
    await expect(page.getByText("Shift created")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Your shift timeline")).toBeVisible({ timeout: 15_000 });

    // Hindi toggle translates worker-facing labels
    await page.getByRole("button", { name: "हिंदी" }).click();
    await expect(page.getByText("चेक-इन").first()).toBeVisible();
    await page.getByRole("button", { name: "EN", exact: true }).click();
    await expect(page.getByText("Check-ins").first()).toBeVisible();
  });
});
