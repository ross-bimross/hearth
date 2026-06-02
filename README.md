# Hearth

**Family memory & coordination infrastructure.**

Hearth turns the messages, photos, and caregiver updates families already generate into a continuously updated understanding of their child — a longitudinal timeline, developmental synthesis, and shared coordination layer for the whole care team.

## Architecture

Monorepo, two ingestion paths into one backend.

```
apps/
  api/        Next.js + Postgres + Claude — webhook, share endpoint, timeline, briefs
  mobile/     Expo (React Native) — share-target, timeline UI, morning brief
packages/
  shared/     TypeScript types for Child, Event, Brief (consumed by api + mobile)
```

### Ingestion sources (pluggable)

- `whatsapp_bot` — Twilio WhatsApp Business webhook (ambient, low-friction)
- `share_sheet` — iOS/Android share target → mobile app → api (explicit consent, platform-independent)
- `manual_entry` — direct entry in the mobile app
- `calendar` — events that trigger trip / appointment briefs

### Core loop

1. Care team member shares a message / photo / voice note (via bot or share sheet)
2. API runs Claude extraction → typed events (`SleepEvent`, `MealEvent`, `VocabEvent`, `MoodEvent`, ...)
3. Events update the child's longitudinal record + LLM-maintained narrative summary
4. Synthesis surfaces (morning brief, trip brief, weekly arc) read from that record

## Local quickstart (Twilio sandbox prototype)

You need: Docker, an Anthropic API key, a Twilio account (free), and `ngrok` (or any HTTPS tunnel).

```sh
cp .env.example .env
# fill in ANTHROPIC_API_KEY and SEED_PARENT_PHONE (your phone in E.164)

docker compose up -d postgres
docker compose run --rm api pnpm prisma migrate dev --name init
docker compose run --rm api pnpm db:seed
docker compose up api
```

In another terminal:

```sh
ngrok http 3000
# copy the https URL
```

Then in Twilio Console → Messaging → Try WhatsApp:

1. Join the sandbox by sending the join code from your phone
2. Set the "When a message comes in" webhook to `https://<ngrok>.ngrok.app/api/webhooks/twilio` (POST)
3. Message the sandbox number — events land in the DB
4. Check the morning brief: `curl http://localhost:3000/api/briefs/morning?childId=seed-child`

## Status

Pre-MVP scaffold. Single family, single child, real data target for AI Builder Bootcamp — Maven 2026.
