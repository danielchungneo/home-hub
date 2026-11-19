/**
 * Link one Strava athlete to a household member. Run once per person:
 *   pnpm strava:login -- --member daniel
 *   pnpm strava:login -- --member shelby
 *
 * Strava Authorization Callback Domain must allow 127.0.0.1
 * Redirect URI: http://127.0.0.1:8790/callback
 * Scope: activity:read_all,read
 */
import { createServer } from 'node:http'
import { createClient } from '@supabase/supabase-js'
import { config as loadEnv } from 'dotenv'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Database, Json } from '@hub/shared'

loadEnv({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') })

const clientId = process.env.STRAVA_CLIENT_ID
const clientSecret = process.env.STRAVA_CLIENT_SECRET
const supabaseUrl = process.env.SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const householdId = process.env.HOUSEHOLD_ID ?? '11111111-1111-1111-1111-111111111111'
const redirectUri = 'http://127.0.0.1:8790/callback'
const scope = 'read,activity:read_all'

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

if (!clientId || !clientSecret || !supabaseUrl || !serviceKey) {
  console.error('Fill packages/strava/.env (see .env.example) first.')
  process.exit(1)
}

const db = createClient<Database>(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const authUrl =
  'https://www.strava.com/oauth/authorize?' +
  new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    approval_prompt: 'force',
    scope,
  }).toString()

type TokenResponse = {
  access_token?: string
  refresh_token?: string
  expires_at?: number
  athlete?: { id?: number; firstname?: string; lastname?: string; username?: string }
  message?: string
  errors?: unknown
}

async function exchangeCode(code: string) {
  const res = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: Number(clientId),
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
    }),
  })
  const data = (await res.json()) as TokenResponse
  if (!res.ok || !data.access_token || !data.athlete?.id) {
    throw new Error(data.message ?? `token ${res.status}`)
  }
  return data
}

async function saveAccount(tokens: TokenResponse) {
  const athleteId = String(tokens.athlete!.id)
  const athleteName =
    [tokens.athlete?.firstname, tokens.athlete?.lastname].filter(Boolean).join(' ').trim() ||
    tokens.athlete?.username ||
    athleteId
  const expiresAt = tokens.expires_at
    ? new Date(tokens.expires_at * 1000).toISOString()
    : null
  const meta = {
    member_id: memberId,
    athlete_name: athleteName,
    athlete_id: athleteId,
  } as Json

  const { data: existing } = await db
    .from('integrations')
    .select('id')
    .eq('household_id', householdId)
    .eq('provider', 'strava')
    .eq('account_key', athleteId)
    .maybeSingle()

  if (existing?.id) {
    const patch: Database['public']['Tables']['integrations']['Update'] = {
      access_token: tokens.access_token ?? null,
      expires_at: expiresAt,
      meta,
    }
    if (tokens.refresh_token) patch.refresh_token = tokens.refresh_token
    const { error } = await db.from('integrations').update(patch).eq('id', existing.id)
    if (error) throw new Error(error.message)
  } else {
    if (!tokens.refresh_token) {
      throw new Error('Strava did not return a refresh_token. Revoke the app and try again.')
    }
    const { error } = await db.from('integrations').insert({
      household_id: householdId,
      provider: 'strava',
      account_key: athleteId,
      access_token: tokens.access_token ?? null,
      refresh_token: tokens.refresh_token,
      expires_at: expiresAt,
      meta,
    })
    if (error) throw new Error(error.message)
  }

  console.log(`\nLinked Strava athlete ${athleteName} (${athleteId}) → ${memberSlug}`)
  console.log('Next: deploy strava-webhook, then run `pnpm strava:webhook-subscribe`.\n')
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1:8790')
    if (url.pathname !== '/callback') {
      res.writeHead(404).end('Not found')
      return
    }
    const code = url.searchParams.get('code')
    const err = url.searchParams.get('error')
    const scopeGranted = url.searchParams.get('scope') ?? ''
    if (err || !code) {
      res.writeHead(400, { 'Content-Type': 'text/plain' }).end(`Auth failed: ${err ?? 'missing code'}`)
      server.close()
      process.exit(1)
    }
    if (!scopeGranted.includes('activity:read_all') && !scopeGranted.includes('activity:read')) {
      res
        .writeHead(400, { 'Content-Type': 'text/plain' })
        .end(`Missing activity read scope (got: ${scopeGranted}). Approve activity access and try again.`)
      server.close()
      process.exit(1)
    }

    const tokens = await exchangeCode(code)
    await saveAccount(tokens)

    res.writeHead(200, { 'Content-Type': 'text/html' }).end(
      `<h1>Strava linked</h1><p>${memberSlug} is connected. You can close this tab.</p>`,
    )
    server.close()
    process.exit(0)
  } catch (e) {
    console.error(e)
    res.writeHead(500, { 'Content-Type': 'text/plain' }).end(e instanceof Error ? e.message : 'Error')
    server.close()
    process.exit(1)
  }
})

server.listen(8790, '127.0.0.1', () => {
  console.log('Open this URL, approve Strava activity access:\n')
  console.log(authUrl + '\n')
  console.log(`After approval, the athlete maps → ${memberSlug}.\n`)
})
