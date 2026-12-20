# WarmShift — 3-Minute Demo Storyboard & Narration Script

Recording: Playwright (`e2e/demo-video.spec.ts`, video on) drives the real
application; captions are burned into the recording; voiceover generated with
macOS `say` and muxed with ffmpeg. Raw recording: `test-results/` (regenerable
with `pnpm exec playwright test --project=demo-video`). Final: `artifacts/demo-warmshift.mp4`.

| Time (approx.) | On screen | Narration |
|---|---|---|
| 0:00–0:08 | Dashboard loads (Jaipur, Demo Rider) | "Winter nights hit India's outdoor workers first. Delivery riders, security guards, and street vendors start before sunrise, in the coldest hours of the day. WarmShift turns a live weather forecast into a practical shift plan." |
| 0:08–0:16 | Current weather, shift, next check-in cards | "This is Demo Rider in Jaipur. The dashboard shows the current feels-like temperature, the upcoming shift, the next buddy check-in, and an explainable cold-weather planning signal." |
| 0:16–0:24 | Planning signal: coldest/highest-risk hours, checklist | "The planning signal explains itself — coldest hour, highest-risk hour, overnight hours — from a transparent scoring model documented in the code, not AI guessing." |
| 0:24–0:34 | Plan shift form (buddy Amit, Security guard) | "Planning a shift takes seconds: where you work, when, and who your trusted buddy is." |
| 0:34–0:42 | Hourly timeline with risk + recommendations | "WarmShift fetches the live Open-Meteo forecast and builds an hour-by-hour timeline with temperatures, wind, rain, risk levels, and reminders to check in or warm up." |
| 0:42–0:50 | Check-ins view, simulated missed check-in → Overdue | "At each check-in, the worker confirms they are okay. Miss one, and the check-in is marked overdue automatically, and an alert appears for the buddy." |
| 0:50–0:56 | Alerts inbox | "In this version that escalation is honestly in-app only. No fake SMS or WhatsApp messages." |
| 0:56–1:00 | Hindi toggle | "The worker experience is available in English and Hindi." |
| 1:00–end | Dashboard + closing caption | "Under the hood, WarmShift runs on AWS SAM local Lambda functions, a local API Gateway, DynamoDB Local, and the live Open-Meteo API. No cloud account, no deployment — just genuine AWS serverless tooling running locally. Every shift deserves a safer start." |

Total runtime ≈ 55–65 seconds (well under the 3-minute limit).
