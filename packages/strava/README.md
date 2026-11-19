# Strava sync tooling

Link household members’ Strava accounts and register the push webhook so completed runs land in `activities` (and complete today’s cardio plan + 15★).

## One-time Strava app setup

1. Create an API application at [strava.com/settings/api](https://www.strava.com/settings/api).
2. Set **Authorization Callback Domain** to `127.0.0.1`.
3. Copy Client ID + Client Secret into `packages/strava/.env` (see `.env.example`).
4. Pick a verify token (any secret string) and set the same value as:
   - `STRAVA_VERIFY_TOKEN` in `.env`
   - Supabase edge secret `STRAVA_VERIFY_TOKEN`
5. Fill `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `HOUSEHOLD_ID` in `.env`.
6. Set edge secrets:

```bash
supabase secrets set STRAVA_CLIENT_ID=... STRAVA_CLIENT_SECRET=... STRAVA_VERIFY_TOKEN=... --project-ref YOUR_REF
```

7. Deploy the webhook (JWT off — Strava cannot send a Supabase JWT):

```bash
supabase functions deploy strava-webhook --no-verify-jwt
```

## Link athletes

```bash
pnpm install
pnpm strava:login -- --member daniel
pnpm strava:login -- --member shelby   # if needed
```

Each login stores tokens on `integrations` (`provider: strava`, `account_key` = athlete id, `meta.member_id`).

## Register the webhook

```bash
pnpm strava:webhook-subscribe
pnpm strava:webhook-subscribe -- --list
```

Strava will GET the edge function with a hub challenge; the function echoes `hub.challenge` when the verify token matches.

## Backfill history (optional)

Pull recent cardio into `activities` so the coach has real history (no stars for past days):

```bash
pnpm strava:backfill -- --member daniel
pnpm strava:backfill -- --member daniel --months 3
```

## What happens on a run

1. You save a run (or walk / ride / swim) in Strava.
2. Strava POSTs to `strava-webhook`.
3. The function refreshes the athlete token, fetches the activity, and calls `import_strava_activity`.
4. The activity is upserted with `source: 'strava'`. If today’s cardio plan is still open, `plan_part` is set and **15★** are awarded.
5. The kiosk Workout tab updates over Realtime.

## Settings

Settings → Workout coach shows which adults have a linked Strava athlete (read-only; linking stays on this CLI).
