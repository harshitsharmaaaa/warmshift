import { expect, test } from "@playwright/test";
import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Records a genuine asciinema capture (artifacts/aws-proof.cast) of a real
 * terminal session executing against the running local stack:
 * SAM local API health, DynamoDB Local tables, a live `sam local invoke`,
 * and DynamoDB Local scans of the seeded shift + notification.
 * The cast is replayed in Chromium (asciinema-player) and screen-recorded;
 * no output is fabricated. Re-record the cast with:
 *   asciinema rec --overwrite --window-size 108x32 --command "bash scripts/aws-proof.sh" artifacts/aws-proof.cast
 * (stack must be running via `pnpm dev` first.)
 */
const PLAYER = "node_modules/asciinema-player/dist/bundle";
const FILES: Record<string, string> = {
  "/player.js": `${PLAYER}/asciinema-player.js`,
  "/player.css": `${PLAYER}/asciinema-player.css`,
  "/asciinema-player-worker.js": `${PLAYER}/asciinema-player-worker.js`,
  "/asciinema-player-ui.js": `${PLAYER}/asciinema-player-ui.js`,
};

test("record AWS terminal proof segment", async ({ page }) => {
  const cast = fs.readFileSync(path.join(process.cwd(), "artifacts/aws-proof.cast"), "utf8");

  await page.route("http://player.local/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/aws-proof.cast") {
      await route.fulfill({ status: 200, contentType: "application/json", body: cast });
      return;
    }
    const file = FILES[url.pathname];
    if (file && fs.existsSync(file)) {
      await route.fulfill({
        status: 200,
        contentType: url.pathname.endsWith(".css") ? "text/css" : "text/javascript",
        body: fs.readFileSync(file, "utf8"),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: "text/html", body: HTML });
  });

  await page.goto("http://player.local/");
  await page.addScriptTag({ url: "http://player.local/player.js" });
  await page.addStyleTag({ url: "http://player.local/player.css" });

  await page.evaluate(() => {
    const w = window as unknown as {
      AsciinemaPlayer: { create: (src: string, el: HTMLElement, opts: object) => void };
    };
    w.AsciinemaPlayer.create("http://player.local/aws-proof.cast", document.getElementById("player")!, {
      autoPlay: true,
      speed: 1.15,
      fit: "both",
      theme: "asciinema",
      controls: false,
    });
  });

  // Wait until the final stored-data output is on screen, then linger.
  await expect(page.getByText(/has not heard from the worker/)).toBeVisible({ timeout: 90_000 });
  await page.waitForTimeout(4000);
});

const HTML = `<!doctype html>
<html><head><meta charset="utf-8"><style>
html,body{margin:0;height:100%;background:#111;}
body{display:flex;align-items:center;justify-content:center;}
#player{width:1180px;max-width:96vw;}
</style></head><body><div id="player"></div></body></html>`;
