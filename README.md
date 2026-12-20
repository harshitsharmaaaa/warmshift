# WarmShift — Every shift deserves a safer start

**Weather-aware shift planning and buddy check-ins for India's outdoor workforce.**

Winter in northern India arrives before sunrise — exactly when delivery riders,
security guards, street vendors and other outdoor workers start their shifts.
WarmShift turns a live weather forecast into an actionable, hour-by-hour shift
plan: when will it be coldest, how risky is each hour, what should I prepare,
and who is looking out for me? A built-in buddy check-in system lets a worker
confirm they're OK through the shift — and a missed check-in automatically
posts an in-app buddy-escalation notification (in this single-worker demo it
appears in the app's notification inbox; no external message reaches the
buddy's phone).

![Dashboard](docs/screenshots/01-dashboard-desktop.png)

---

## 1. What is WarmShift?

WarmShift is **not** another weather dashboard. It is a shift-planning product
built specifically for people who work outdoors in winter:

- **Live weather intelligence** — real Open-Meteo forecast data (temperature,
  feels-like/apparent temperature, humidity, wind, precipitation) for the
  exact hours of your shift, with location search via the Open-Meteo
  geocoding API.
- **An explainable cold-weather planning engine** — a deterministic score
  (0–100) per hour and per shift, with documented weights, producing four
  planning states — **Low · Watch · Elevated · High** — and explaining *why*
  ("feels-like temperature is very low", "strong wind", "overnight hours"…).
- **A personalised shift timeline** — every hour of the shift with expected
  temperature, planning risk, condition-based recommendations, and scheduled
  check-in / warm-up reminders.
- **A buddy check-in system** — scheduled check-ins every 30–120 minutes;
  states Scheduled → Due → Completed, and **Overdue** with automatic in-app
  escalation to the buddy after a configurable grace period (15 minutes by
  default), de-duplicated so alerts are never sent twice.
- **English + Hindi** — the full worker-facing UI toggles between English and
  straightforward Hindi.
- **A one-tap demo** — the app seeds itself with "Demo Rider" in Jaipur on an
  upcoming 4:30–10:00 AM shift, including a deterministic overdue scenario.
  Reset anytime from the sidebar.

![Shift timeline](docs/screenshots/02-timeline-desktop.png)

## 2. The problem

Millions of Indians work outdoors through winter nights and early mornings —
in Jaipur, Delhi and across the north, January mornings routinely feel like
single digits. These workers plan their day around the cold without any tool
that speaks their reality: generic weather apps show today's high/low, not
"your 4:30–10 AM shift, hour by hour, with what to wear and when to take a
warm-up break". And when something goes wrong at 5 AM, there is usually
nobody who notices quickly. WarmShift addresses both gaps: preparation *and*
a safety check-in loop with someone the worker trusts.

## 3. Who it helps

- **Delivery riders** (e.g. food/grocery delivery) starting pre-dawn rounds
- **Security guards** on overnight and early-morning duty
- **Street vendors** setting up before the city wakes
- Construction, traffic/civic and other outdoor workers in winter

## 4. How it works

1. Pick a location (search or presets), occupation, shift date/times,
   check-in interval, and your buddy's first name.
2. WarmShift fetches the **live Open-Meteo forecast** for the shift window and
   generates your plan: overall planning signal with reasons, coldest hour,
   highest-risk hour, overnight hours, extra-preparation periods, and a
   preparation checklist (interactive — tap items off as you pack).
3. Your **hourly timeline** shows temperature, feels-like temperature, wind,
   rain, risk level and recommendations per hour, with markers where buddy
   check-ins fall due during the shift.
4. During the shift, tap **"I'm OK — confirm check-in"** at each due time.
   The dashboard processes due check-ins on load and every 30 seconds.
5. Miss a check-in beyond the grace period and the checking-in Lambda marks
   it **Overdue** and posts an in-app buddy-escalation notification to the
   app's notification inbox. (In this single-worker demo escalation is
   deliberately **in-app only** — no SMS/WhatsApp/email or separate-device
   message reaches the buddy, and none is claimed.)

![Check-ins](docs/screenshots/03-checkins-desktop.png)
![Alerts](docs/screenshots/04-alerts-desktop.png)

### The planning score (transparent by design)

Per forecast hour, 0–100 points from five documented components
(`backend/src/domain/risk.js`):

| Component | Max | How |
|---|---|---|
| Cold stress | 45 | Linear in apparent (feels-like) temperature: 20 °C → 0, 0 °C → 45 |
| Wind | 20 | Linear: 0 → 40 km/h |
| Precipitation | 15 | Linear: 0 → 5 mm/h |
| Time of day | 12 | Overnight/early morning (22:00–05:59) = 12, 06:00 = 8, evening = 4 |
| Exposure duration | 8 | Shift length ≥10 h = 8, ≥8 h = 6, ≥6 h = 4, ≥4 h = 2 |

Bands: **Low** 0–24 · **Watch** 25–44 · **Elevated** 45–64 · **High** 65–100.
The whole-shift score averages the peak hour and the mean hour. These are
product planning heuristics — **not** an official IMD warning and **not** a
medical assessment. The engine is pure, deterministic and unit-tested,
including band boundary conditions.

## 5. Feature highlights

- Mobile-first responsive UI (desktop sidebar / mobile bottom navigation),
  warm winter design system, Lucide icons, accessible labels and large touch targets
- Live weather with honest states: retrieval time shown; errors surface instead of fabricated data
- Location search (Open-Meteo geocoding) + one-tap city presets
- Explainable risk: every label carries its reasons; recommendations respond to actual conditions (wind layers, keep-dry, hand/head protection, warm-up breaks, visibility…)
- Buddy check-ins with Scheduled/Due/Completed/Overdue states, grace period, audit timestamps (`completedAt`, `escalatedAt`), and exactly-once escalation (deterministic notification IDs + conditional writes)
- Deterministic demo: resettable seed with a real forecast-driven plan and a pre-built overdue scenario — judges need zero setup
- English/Hindi toggle across all worker-facing screens

![Mobile dashboard](docs/screenshots/05-dashboard-mobile.png)
![Mobile check-ins](docs/screenshots/06-checkins-mobile.png)

## 6. Screenshots

See `docs/screenshots/` (dashboard, timeline, check-ins and alerts on desktop
and mobile — captured from the running app with Playwright,
`e2e/screenshots.spec.ts`). A 90-second captioned demo video with voiceover is
at `artifacts/demo-warmshift.mp4` (storyboard: `docs/demo-script.md`) — it ends
with a live-terminal segment showing the SAM local API, a real
`sam local invoke`, and DynamoDB Local storing the demo's data.

## 7. Architecture

```mermaid
flowchart LR
    subgraph Browser["Worker's browser (mobile / desktop)"]
        UI["Next.js 16 frontend<br/>(React, TypeScript, Tailwind)<br/>EN / हिंदी UI"]
    end

    subgraph Local["Local AWS runtime (this machine)"]
        APIGW["API Gateway<br/>(SAM local emulation)"]
        subgraph Lambdas["Lambda nodejs22.x (arm64) via SAM local"]
            H1["Health · Weather · Geocode"]
            H2["Shifts CRUD + plan generation"]
            H3["Check-ins<br/>create / complete / process-due"]
            H4["Notifications · Demo reset/overdue"]
        end
        DDB["DynamoDB Local<br/>WarmShiftShifts<br/>WarmShiftCheckins<br/>WarmShiftNotifications"]
        EB["EventBridge schedule<br/>(defined, DISABLED — future cloud use)"]
    end

    WX["Open-Meteo API<br/>(live forecast + geocoding)"]

    UI -- "REST / JSON (CORS)" --> APIGW --> Lambdas
    Lambdas -->|"AWS SDK v3"| DDB
    Lambdas -->|"HTTPS fetch"| WX
    EB -.->|"never activated locally"| H3
```

**Data model** (single-worker demo profile, `workerId` = `demo-worker`):

| Table | Partition key | Sort key | GSI |
|---|---|---|---|
| `WarmShiftShifts` | `workerId` | `shiftId` | — |
| `WarmShiftCheckins` | `workerId` | `checkInId` | `GSI1`: `shiftId` / `dueAt` |
| `WarmShiftNotifications` | `workerId` | `notificationId` | — |

## 8. AWS open-source tooling — what actually ran

WarmShift was built and verified **entirely locally** with genuine AWS
open-source/serverless tooling, as expressly permitted by the Winter Hacks
brief. **No personal AWS account was used, no cloud deployment was performed,
and no AWS credentials exist on the development machine.**

- **AWS SAM CLI** — `sam build`, `sam local invoke`, and `sam local start-api`
  run the 15 Lambda functions (nodejs22.x, arm64) behind a local API Gateway
  emulation. `sam validate` passes; `sam deploy` was never run.
- **DynamoDB Local** (official Docker image) — all persistence, exercised via
  the AWS SDK for JavaScript v3 (`@aws-sdk/client-dynamodb`; the backend uses
  only the client bundled in the Lambda runtime plus small local marshalling
  helpers).
- **EventBridge** — a disabled-by-default hourly schedule for the
  overdue-processing Lambda is defined in `infrastructure/template.yaml` for a
  future cloud deployment. It has **not** been deployed or activated; locally,
  `POST /api/checkins/process-due` does the same work and the dashboard calls
  it on load and every 30 s.
- **SNS** — documented as a future integration only; no fake SNS implementation.
- **Open-Meteo** — live forecast + geocoding over HTTPS (attribution: weather
  data by Open-Meteo.com, CC BY 4.0).

## 9. Local setup

Prerequisites: Node.js ≥ 20 with pnpm, Docker (Desktop), AWS SAM CLI.
On this project's reference machine (macOS Apple Silicon) SAM needs:

```bash
export DOCKER_HOST=unix://$HOME/.docker/run/docker.sock
```

That variable is applied automatically by `pnpm dev`'s orchestrator.

```bash
pnpm install
pnpm dev            # DynamoDB Local → tables → SAM API (3000) → seed → Next.js (3001)
```

Then open **http://localhost:3001**. Stop with Ctrl+C (the DynamoDB Local
container keeps running; remove it with `docker rm -f warmshift-ddb-local`).

Staged alternative:

```bash
pnpm dev:services   # DynamoDB Local in Docker (port 8000)
pnpm db:setup       # create the three tables (idempotent)
pnpm dev:backend    # sam local start-api (port 3000)
pnpm db:seed        # seed the demo via POST /api/demo/reset
pnpm dev:web        # Next.js dev server (port 3001)
```

Demo credentials: none. Local SDK dummy credentials (`dummy`/`dummy`) are
used only against DynamoDB Local via environment variables. Copy
`.env.example` to `.env.local` only if you need custom ports/worker id.

Environment variables (see `.env.example` for the full list):
`NEXT_PUBLIC_API_BASE` (default `http://localhost:3000`),
`NEXT_PUBLIC_DEMO_WORKER_ID` (`demo-worker`), `DYNAMODB_ENDPOINT`
(`http://host.docker.internal:8000` inside Lambda containers, set by the SAM
template), `LOCAL_DYNAMODB_ENDPOINT` (`http://localhost:8000` for host
scripts), `CHECKIN_GRACE_MINUTES` (`15`), `API_BASE` (scripts/tests).

## 10. API structure

All responses are `{ "ok": true, "data": … }` or
`{ "ok": false, "error": { "code", "message" } }` with CORS enabled.

| Method & path | Purpose |
|---|---|
| `GET /health` | Backend health |
| `GET /api/weather?latitude=&longitude=` | Live Open-Meteo forecast (normalised, Kolkata-offset instants) |
| `GET /api/geocode?q=` | Location search |
| `GET /api/shifts` · `POST /api/shifts` | List / create shift (creates plan + scheduled check-ins) |
| `GET /api/shifts/{shiftId}` | Get one shift |
| `GET /api/shifts/{shiftId}/plan` | Regenerate plan from a fresh forecast |
| `POST /api/shifts/{shiftId}/start` | Mark shift Active |
| `GET /api/shifts/{shiftId}/checkins` · `POST …/checkins` | List / add check-in (`dueAt` or `dueInMinutes`) |
| `POST /api/checkins/{checkInId}/complete` | Confirm a check-in |
| `POST /api/checkins/process-due` | Advance Due/Overdue states + escalate (idempotent) |
| `GET /api/notifications` | In-app notification inbox |
| `POST /api/demo/reset` · `POST /api/demo/overdue` | Reseed demo · deterministic overdue scenario |

## 11. Testing

```bash
pnpm test               # unit tests (risk bands, plan aggregation, timezones, check-in states, validation, dedupe ids)
pnpm test:integration   # API integration vs SAM local + DynamoDB Local + live Open-Meteo (stack must be running)
pnpm exec playwright test --project=e2e          # browser journey: dashboard → check-in → overdue → alerts → create shift → Hindi
pnpm exec playwright test --project=screenshots  # regenerate docs/screenshots/*.png
pnpm exec playwright test --project=demo-video   # re-record the raw demo walkthrough
pnpm lint && pnpm exec tsc --noEmit && pnpm build
```

Verified end-to-end before publication: SAM build + local invoke, SAM
`start-api` HTTP flows, DynamoDB Local CRUD through the real API, unit +
integration suites, Playwright browser journey, and the Next.js production
build.

## 12. Limitations

- **Local only.** The backend runs via SAM local + DynamoDB Local; nothing is
  deployed to AWS and no AWS account is required (or used). The EventBridge
  schedule in the template is disabled and would need real resources, IAM
  permissions and table ARNs to activate in a future cloud deployment.
- **Single demo worker.** Data is scoped by a `workerId` (default
  `demo-worker`); there is no auth or multi-user accounts — by design for the
  hackathon demo (no real phone numbers or PII are collected; buddy is a
  first name only).
- **In-app escalation only.** Overdue alerts appear in the app's notification
  inbox. No SMS/WhatsApp/email is sent, and the UI says so plainly.
- **Heuristic risk score.** Planning bands are a transparent product heuristic
  for preparation, not an IMD warning or medical guidance.
- **Forecast coverage.** Plans need Open-Meteo forecast hours covering the
  shift (up to 7 days ahead); otherwise the API returns an honest 422.
- Shift times are entered as local wall-clock times (India-centric; the
  location's timezone from geocoding is honoured when converting).

## 13. Future improvements

- Deploy the SAM template to a real AWS account: API Gateway + Lambda +
  DynamoDB (on-demand) + EventBridge hourly schedule enabling `process-due`,
  with least-privilege IAM per function
- SNS (or a messaging provider) for real buddy alerts, with explicit consent
  and contact handling; multi-worker accounts with proper auth
- IMD weather warnings as an additional, clearly-sourced signal
- Offline/PWA support for low-connectivity areas, voice-first check-in
  confirmation, and team/fleet views for employers and NGOs

---

**Attribution:** Weather data by [Open-Meteo.com](https://open-meteo.com)
(CC BY 4.0). Built for Winter Hacks 2026 with AWS SAM, DynamoDB Local and the
AWS SDK for JavaScript v3 — running locally, deployed nowhere.

**AI coding tools used** (disclosed per the hackathon brief): OpenCode 2.5.1
with Muse Ember 1.1 Free. No other AI coding tools were used.
