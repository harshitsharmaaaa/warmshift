# WarmShift — Demo Storyboard & Narration Script

Final video: `artifacts/demo-warmshift.mp4` (≈90 seconds, captioned, voiceover).

**How it was made (no fabrication):**
- App segment: Playwright (`e2e/demo-video.spec.ts`) drives the real
  Next.js app against the real local stack (SAM local API + DynamoDB
  Local + live Open-Meteo), with on-screen captions. Main segment trimmed
  to the end of its narration (70 s).
- AWS proof segment: a genuine asciinema PTY recording of a real terminal
  session executing `scripts/aws-proof.sh` against the running stack
  (SAM local health, DynamoDB Local `list-tables`, `sam local invoke`,
  DynamoDB Local scans) — replayed in Chromium via asciinema-player and
  screen-recorded (`e2e/aws-segment.spec.ts`). Cast kept at
  `artifacts/aws-proof.cast`. (macOS AVFoundation screen capture was
  unavailable in this environment, hence the PTY-cast method.)
- Voiceover: macOS `say` (Samantha), muxed with ffmpeg.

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
| 1:00–1:10 | Dashboard + closing line | "Under the hood, WarmShift runs on AWS SAM local Lambda functions, a local API Gateway, DynamoDB Local, and the live Open-Meteo API. No cloud account, no deployment — just genuine AWS serverless tooling running locally. Every shift deserves a safer start." |
| 1:10–1:30 | **Live terminal proof**: SAM local API health, `sam local invoke` (200), DynamoDB Local tables + scans of the seeded shift and notification | "And the AWS layer is real, running on this machine. The SAM local API serving Lambda functions. A live invocation, returning healthy. And DynamoDB Local, storing the very shifts and notifications from this demo. Genuine AWS serverless tooling, running locally, with no cloud account at all." |

Total runtime ≈ 90 seconds (well under the 3-minute limit).
