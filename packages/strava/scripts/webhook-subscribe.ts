/**
 * Create or list the Strava push subscription for home-hub.
 *   pnpm strava:webhook-subscribe
 *   pnpm strava:webhook-subscribe -- --list
 *
 * Requires the strava-webhook edge function to be deployed and
 * STRAVA_VERIFY_TOKEN set as a Supabase secret (same value as .env).
 */
import { config as loadEnv } from 'dotenv'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

loadEnv({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') })

const clientId = process.env.STRAVA_CLIENT_ID
const clientSecret = process.env.STRAVA_CLIENT_SECRET
const verifyToken = process.env.STRAVA_VERIFY_TOKEN
const supabaseUrl = process.env.SUPABASE_URL

if (!clientId || !clientSecret || !verifyToken || !supabaseUrl) {
  console.error('Fill packages/strava/.env (STRAVA_CLIENT_ID/SECRET, STRAVA_VERIFY_TOKEN, SUPABASE_URL).')
  process.exit(1)
}

const callbackUrl = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/strava-webhook`
const listOnly = process.argv.includes('--list')

async function listSubs() {
  const url =
    'https://www.strava.com/api/v3/push_subscriptions?' +
    new URLSearchParams({ client_id: clientId!, client_secret: clientSecret! })
  const res = await fetch(url)
  const data = (await res.json()) as unknown
  if (!res.ok) {
    console.error(data)
    process.exit(1)
  }
  console.log(JSON.stringify(data, null, 2))
}

async function createSub() {
  console.log(`Creating subscription → ${callbackUrl}`)
  const res = await fetch('https://www.strava.com/api/v3/push_subscriptions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId!,
      client_secret: clientSecret!,
      callback_url: callbackUrl,
      verify_token: verifyToken!,
    }),
  })
  const data = (await res.json()) as { id?: number; message?: string; errors?: unknown }
  if (!res.ok) {
    console.error('Failed to create subscription:', data)
    console.error('\nTips:')
    console.error('  - Deploy: supabase functions deploy strava-webhook --no-verify-jwt')
    console.error('  - Secrets: STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_VERIFY_TOKEN')
    console.error('  - List existing: pnpm strava:webhook-subscribe -- --list')
    process.exit(1)
  }
  console.log('Subscription created:', data)
}

if (listOnly) {
  await listSubs()
} else {
  await createSub()
}
