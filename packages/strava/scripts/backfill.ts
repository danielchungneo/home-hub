/**
 * Import recent Strava cardio into activities for the coach history.
 *   pnpm strava:backfill -- --member daniel
 *   pnpm strava:backfill -- --member daniel --months 3
 *
 * Past days are logged only (no stars). Today's open cardio still awards via the RPC.
 */
import { createClient } from '@supabase/supabase-js'
import { config as loadEnv } from 'dotenv'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Database } from '@hub/shared'

loadEnv({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') })

const clientId = process.env.STRAVA_CLIENT_ID
const clientSecret = process.env.STRAVA_CLIENT_SECRET
const supabaseUrl = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const householdId = process.env.HOUSEHOLD_ID ?? '11111111-1111-1111-1111-111111111111'

const MEMBER_IDS: Record<string, string> = {
  daniel: '22222222-2222-2222-2222-222222222201',
  shelby: '22222222-2222-2222-2222-222222222202',
  noah: '22222222-2222-2222-2222-222222222203',
}

function argValue(flag: string): string | undefined {
  const i = process.argv.indexOf(flag)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const memberSlug = (argValue('--member') ?? 'daniel').toLowerCase()
if (!(memberSlug in MEMBER_IDS)) {
  console.error(`Unknown --member ${memberSlug}. Use daniel|shelby|noah.`)
  process.exit(1)
}
const memberId = MEMBER_IDS[memberSlug]!
const months = Math.max(1, Math.min(24, Number(argValue('--months') ?? '3') || 3))

if (!clientId || !clientSecret || !supabaseUrl || !serviceKey) {
  console.error('Fill packages/strava/.env (see .env.example) first.')
  process.exit(1)
}

const db = createClient<Database>(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

type Integration = {
  id: string
  account_key: string
  access_token: string | null
  refresh_token: string | null
  expires_at: string | null
  meta: Record<string, unknown>
}

type StravaSummary = {
  id: number
  name?: string
  type?: string
  sport_type?: string
  moving_time?: number
  elapsed_time?: number
  distance?: number
  start_date_local?: string
}

function mapKind(sport: string | undefined): 'run' | 'walk' | 'bike' | 'swim' | null {
  const s = (sport ?? '').toLowerCase()
  if (s === 'run' || s === 'trailrun' || s === 'virtualrun') return 'run'
  if (s === 'walk' || s === 'hike') return 'walk'
  if (s === 'ride' || s === 'virtualride' || s === 'gravelride' || s === 'mountainbikeride' || s === 'ebikeride') {
    return 'bike'
  }
  if (s === 'swim') return 'swim'
  return null
}

async function refreshAccessToken(integration: Integration) {
  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: Number(clientId),
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: integration.refresh_token,
    }),
  })
  const data = (await res.json()) as {
    access_token?: string
    refresh_token?: string
    expires_at?: number
    message?: string
  }
  if (!res.ok || !data.access_token) {
    throw new Error(data.message ?? `refresh ${res.status}`)
  }
  const expiresAt = data.expires_at
    ? new Date(data.expires_at * 1000).toISOString()
    : new Date(Date.now() + 3600_000).toISOString()
  const refreshToken = data.refresh_token ?? integration.refresh_token
  await db
    .from('integrations')
    .update({
      access_token: data.access_token,
      refresh_token: refreshToken,
      expires_at: expiresAt,
    })
    .eq('id', integration.id)
  integration.access_token = data.access_token
  integration.refresh_token = refreshToken
  integration.expires_at = expiresAt
  return data.access_token
}

async function ensureAccessToken(integration: Integration) {
  const expires = integration.expires_at ? Date.parse(integration.expires_at) : 0
  if (integration.access_token && expires > Date.now() + 60_000) {
    return integration.access_token
  }
  if (!integration.refresh_token) throw new Error('No refresh_token; run pnpm strava:login again.')
  return refreshAccessToken(integration)
}

async function listActivities(accessToken: string, afterUnix: number) {
  const out: StravaSummary[] = []
  for (let page = 1; page <= 20; page++) {
    const qs = new URLSearchParams({
      after: String(afterUnix),
      page: String(page),
      per_page: '100',
    })
    const res = await fetch(`https://www.strava.com/api/v3/athlete/activities?${qs}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    const data = (await res.json()) as StravaSummary[] | { message?: string }
    if (!res.ok) {
      const msg = Array.isArray(data) ? `activities ${res.status}` : (data.message ?? `activities ${res.status}`)
      throw new Error(msg)
    }
    const batch = data as StravaSummary[]
    out.push(...batch)
    if (batch.length < 100) break
  }
  return out
}

const { data: integration, error: intErr } = await db
  .from('integrations')
  .select('id, account_key, access_token, refresh_token, expires_at, meta')
  .eq('household_id', householdId)
  .eq('provider', 'strava')
  .filter('meta->>member_id', 'eq', memberId)
  .maybeSingle()

if (intErr) throw new Error(intErr.message)
if (!integration) {
  console.error(`No Strava link for ${memberSlug}. Run: pnpm strava:login -- --member ${memberSlug}`)
  process.exit(1)
}

const row = integration as Integration
const after = new Date()
after.setMonth(after.getMonth() - months)
const afterUnix = Math.floor(after.getTime() / 1000)

console.log(`Backfilling ~${months} months for ${memberSlug} (since ${after.toISOString().slice(0, 10)})…`)

const accessToken = await ensureAccessToken(row)
const activities = await listActivities(accessToken, afterUnix)

let imported = 0
let skipped = 0
let failed = 0

for (const activity of activities) {
  const kind = mapKind(activity.sport_type ?? activity.type)
  if (!kind) {
    skipped++
    continue
  }
  const seconds = activity.moving_time ?? activity.elapsed_time ?? 0
  const minutes = Math.max(1, Math.min(600, Math.round(seconds / 60)))
  const distanceMi =
    activity.distance != null ? Math.round((activity.distance / 1609.344) * 100) / 100 : null
  const date =
    activity.start_date_local && activity.start_date_local.length >= 10
      ? activity.start_date_local.slice(0, 10)
      : null

  const { error } = await db.rpc('import_strava_activity', {
    p_member: memberId,
    p_external_id: String(activity.id),
    p_kind: kind,
    p_title: activity.name ?? kind,
    p_minutes: minutes,
    p_distance_mi: distanceMi,
    p_date: date,
  })

  if (error) {
    failed++
    console.error(`  fail ${activity.id}: ${error.message}`)
    continue
  }
  imported++
  console.log(`  ${date ?? '?'}  ${kind.padEnd(5)}  ${minutes}m  ${distanceMi ?? '-'} mi  ${activity.name ?? ''}`)
}

console.log(
  `\nDone. imported=${imported} skipped_non_cardio=${skipped} failed=${failed} (of ${activities.length} Strava activities)`,
)
console.log('Coach will use these on the next daily plan (or invoke coach now for today).')
