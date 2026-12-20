# WarmShift — Hackathon Submission Pack

## Short description (for the submission form)

WarmShift is a cold-weather shift companion for India's outdoor workforce —
delivery riders, security guards, street vendors and others who start work
before sunrise in winter. It turns the live Open-Meteo forecast into an
explainable, hour-by-hour shift plan (coldest hour, planning-risk signal,
preparation checklist) and a buddy check-in system: workers confirm they're
OK every 30–120 minutes, and a missed check-in automatically escalates to an
in-app alert for their trusted buddy after a 15-minute grace period. The UI
is mobile-first and available in English and Hindi. Built entirely with AWS
open-source tooling running locally — Lambda via AWS SAM (`sam local`),
local API Gateway, DynamoDB Local, AWS SDK v3 — with no AWS account or cloud
deployment, as expressly permitted by the Winter Hacks brief.

## Elevator pitch (30 seconds)

"A delivery rider in Jaipur starts at 4:30 AM — the coldest hour of the day.
WarmShift tells him exactly how cold each hour of his shift will feel, what
to prepare, where to warm up, and checks in with his buddy every 90 minutes.
Miss a check-in, and his buddy is alerted automatically. Weather dashboards
tell you the forecast; WarmShift turns it into a safer shift."

## Demo video

`artifacts/demo-warmshift.mp4` — 79 seconds, captioned, with voiceover.
Storyboard and narration script: `docs/demo-script.md`. Recorded end-to-end
with Playwright driving the real application (`e2e/demo-video.spec.ts`).

## Links to include in the form

- GitHub repository: (this repo)
- Live weather data: Open-Meteo (https://open-meteo.com) — attribution in README
- AWS tooling: AWS SAM CLI, DynamoDB Local, AWS SDK for JavaScript v3

## Honest limitations (state these if asked)

- Runs locally only (SAM local + DynamoDB Local). A disabled-by-default
  EventBridge schedule for the overdue processor is defined in the SAM
  template for a future cloud deployment; it has never been deployed.
- Buddy escalation is in-app only — no SMS/WhatsApp/email is sent.
- The cold-weather planning score is a transparent product heuristic, not
  an official IMD warning or medical assessment.
