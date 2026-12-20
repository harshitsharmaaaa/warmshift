# WarmShift — Hackathon Submission Pack

## Short description (for the submission form)

WarmShift is a cold-weather shift companion for India's outdoor workforce —
delivery riders, security guards, street vendors and others who start work
before sunrise in winter. It turns the live Open-Meteo forecast into an
explainable, hour-by-hour shift plan (coldest hour, planning-risk signal,
preparation checklist) and a buddy check-in system: workers confirm they're
OK every 30–120 minutes, and a missed check-in automatically posts an
**in-app buddy-escalation notification** (visible in the app's notification
inbox in this single-worker demo; no external SMS, WhatsApp, email or
separate-device message is sent to the buddy) after a 15-minute grace period.
The UI is mobile-first and available in English and Hindi. Built entirely
with AWS open-source tooling running locally — Lambda via AWS SAM
(`sam local`), local API Gateway, DynamoDB Local, AWS SDK v3 — with no AWS
account and no cloud deployment, as expressly permitted by the Winter Hacks
brief.

## Full write-up (paste into the submission form)

### Problem

Winter in northern India arrives before sunrise — exactly when delivery
riders, security guards, street vendors and other outdoor workers start
their shifts. January mornings routinely feel like single digits, yet
generic weather apps only show today's high/low. They don't answer the
worker's real questions: *How cold will my 4:30–10:00 AM shift feel, hour by
hour? What should I prepare? Where can I warm up? And who notices if
something goes wrong at 5 AM?*

### Intended users

Delivery riders, security guards, street vendors, construction workers and
other people who work outdoors during winter, particularly in India's
colder northern and central cities.

### What was built

WarmShift, a mobile-first web app that turns a live weather forecast into a
personalised shift plan with a working buddy check-in loop:

- **Live weather intelligence** — real Open-Meteo forecast (temperature,
  feels-like/apparent temperature, humidity, wind, precipitation) for the
  exact hours of the shift, plus location search via the Open-Meteo
  geocoding API.
- **Explainable planning engine** — a deterministic 0–100 cold-weather
  planning score per hour (documented weights: cold stress 45, wind 20,
  precipitation 15, time-of-day 12, duration 8) mapped to Low / Watch /
  Elevated / High, with the reasons shown in the UI ("feels-like temperature
  is very low", "strong wind increases heat loss"…). It identifies the
  coldest working hour, the highest-risk hour, overnight hours and
  extra-preparation periods, and generates a condition-based preparation
  checklist. This is a product planning heuristic — not an official IMD
  warning or medical assessment.
- **Hourly shift timeline** — every shift hour with expected and feels-like
  temperature, planning risk, recommendations (wind-resistant layers, keep
  clothing dry, hand/head protection, warm-up breaks…) and buddy check-in
  reminders.
- **Buddy check-in system** — scheduled check-ins (30–120 min intervals)
  with Scheduled → Due → Completed states. A missed check-in becomes
  Overdue after a 15-minute grace period and escalates exactly once as an
  in-app buddy-escalation notification. This is a single-worker demo: the
  notification appears in the app's notification inbox; **no SMS, WhatsApp,
  email or independent-device notification is sent to the buddy**, and the
  UI says so plainly.
- **English + Hindi** — the full worker-facing experience toggles between
  English and Hindi.
- **Deterministic demo** — one-tap reset seeds "Demo Rider" in Jaipur on an
  upcoming 4:30–10:00 AM shift with a real forecast-driven plan and a
  pre-built overdue scenario, so judges need no setup.

### AWS implementation (honest, local-only)

WarmShift uses genuine AWS open-source/serverless tooling, run locally:

- **AWS SAM CLI** runs 15 Lambda functions (nodejs22.x, arm64) locally,
  behind the SAM local API Gateway emulation (`sam local start-api`);
  `sam build`, `sam validate` and `sam local invoke` were all exercised.
- **DynamoDB Local** (official Docker image) provides persistence for
  shifts, check-ins and notifications, accessed with the AWS SDK for
  JavaScript v3. The demo video's final segment shows this live terminal
  execution (SAM local API health, a real `sam local invoke`, and DynamoDB
  Local scans of the stored shift/notification).
- An EventBridge hourly schedule for the overdue-processing Lambda is
  defined in the SAM template but **disabled** — it has never been deployed
  or activated. Locally, `POST /api/checkins/process-due` performs the same
  processing and the dashboard calls it on load and every 30 seconds.
- **No AWS cloud deployment was performed and no personal AWS account was
  used.** Everything ran on the developer's laptop with AWS's own
  open-source tools, exactly as the brief permits ("Use AWS open-source
  tools on your own machine"). There are no cloud-hosted AWS resources.

Verified before submission: 18 unit tests, a full API integration suite
(SAM local + DynamoDB Local + live Open-Meteo), Playwright browser tests
(including screenshots and the demo recording), lint/typecheck, Next.js
production build, and a clean-slate `pnpm dev` run.

### AI coding tools used (disclosure)

Per the hackathon's AI-tool disclosure requirement:

- **OpenCode 2.5.1** (coding-agent harness)
- **Muse Ember 1.1 Free** (AI model used inside OpenCode)

No other AI coding tools were used. All AWS execution, testing and video
recording were performed by running real commands against the local stack.

### Limitations

- Runs locally only (SAM local + DynamoDB Local); nothing is deployed to AWS.
- Single-worker demo profile: no accounts/auth, and buddy escalation is an
  in-app notification only — it does not reach the buddy's phone.
- The cold-weather planning score is a transparent heuristic, not an
  official IMD warning or medical assessment.

## Elevator pitch (30 seconds)

"A delivery rider in Jaipur starts at 4:30 AM — the coldest hour of the day.
WarmShift tells him exactly how cold each hour of his shift will feel, what
to prepare, where to warm up, and checks in with his buddy every 90 minutes.
Miss a check-in, and an in-app buddy-escalation alert is posted automatically.
Weather dashboards tell you the forecast; WarmShift turns it into a safer shift."

## Demo video

`artifacts/demo-warmshift.mp4` — **90 seconds**, captioned, with voiceover:
the full app walkthrough (dashboard → shift planning → timeline → buddy
check-ins → overdue escalation → Hindi) followed by a live-terminal AWS
proof segment (SAM local API + a real Lambda invocation + DynamoDB Local
data). Storyboard and narration script: `docs/demo-script.md`. The terminal
segment is a genuine asciinema recording of a real PTY session against the
running local stack (`scripts/aws-proof.sh`, replay recorded via
`e2e/aws-segment.spec.ts`); the app segment was recorded with Playwright
driving the real application (`e2e/demo-video.spec.ts`).

### YouTube upload pack

- **File:** `artifacts/demo-warmshift.mp4`
- **Title:** WarmShift — Every Shift Deserves a Safer Start | Winter Hacks 2026
- **Visibility:** UNLISTED
- **Description:**

```
WarmShift — a cold-weather shift companion for India's outdoor workforce.

Delivery riders, security guards and street vendors start before sunrise in
winter. WarmShift turns the live Open-Meteo forecast into an explainable,
hour-by-hour shift plan (coldest hour, planning-risk signal, preparation
checklist) with buddy check-ins every 30-120 minutes and automatic in-app
buddy-escalation notifications when a check-in is missed. Available in
English and Hindi.

Built with AWS open-source tooling running locally: Lambda via AWS SAM
(sam local), local API Gateway, DynamoDB Local and the AWS SDK for
JavaScript v3. No AWS account or cloud deployment was used - the final
segment of this video shows the live terminal execution.

AI coding tools used: OpenCode 2.5.1 with Muse Ember 1.1 Free.

GitHub: https://github.com/harshitsharmaaaa/warmshift
Weather data: Open-Meteo (https://open-meteo.com)
```

- **YouTube URL:** _(add after upload and test signed-out playback)_

## Links to include in the form

- GitHub repository: https://github.com/harshitsharmaaaa/warmshift
- Demo video (YouTube, unlisted): _(add after upload)_
- Live weather data: Open-Meteo (https://open-meteo.com) — attribution in README
- AWS tooling: AWS SAM CLI, DynamoDB Local, AWS SDK for JavaScript v3

## Honest limitations (state these if asked)

- Runs locally only (SAM local + DynamoDB Local). A disabled-by-default
  EventBridge schedule for the overdue processor is defined in the SAM
  template for a future cloud deployment; it has never been deployed.
- Buddy escalation is an in-app notification only in this single-worker
  demo — no SMS/WhatsApp/email or separate-device message reaches the buddy.
- The cold-weather planning score is a transparent product heuristic, not
  an official IMD warning or medical assessment.
