import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "jsr:@supabase/supabase-js@2"

const PROVIDER = "strava"

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
}

type Integration = {
  id: string
  household_id: string
  account_key: string
  access_token: string | null
  refresh_token: string | null
  expires_at: string | null
  meta: Record<string, unknown>
}

type StravaEvent = {
  object_type?: string
  aspect_type?: string
  object_id?: number
  owner_id?: number
  updates?: Record<string, unknown>
}

type StravaActivity = {
  id?: number
  name?: string
  type?: string
  sport_type?: string
  moving_time?: number
  elapsed_time?: number
  distance?: number
  start_date_local?: string
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  })
}

function requireEnv(name: string) {
  const v = Deno.env.get(name)
  if (!v) throw new Error(`Missing ${name}`)
  return v
}

function mapKind(sport: string | undefined): "run" | "walk" | "bike" | "swim" | null {
  const s = (sport ?? "").toLowerCase()
  if (s === "run" || s === "trailrun" || s === "virtualrun") return "run"
  if (s === "walk" || s === "hike") return "walk"
  if (s === "ride" || s === "virtualride" || s === "gravelride" || s === "mountainbikeride" || s === "ebikeride") {
    return "bike"
  }
  if (s === "swim") return "swim"
  return null
}

/** Strava start_date_local is "YYYY-MM-DDTHH:MM:SS" without zone — take the date prefix. */
function localDate(startLocal: string | undefined): string | null {
  if (!startLocal || startLocal.length < 10) return null
  return startLocal.slice(0, 10)
}

async function refreshAccessToken(integration: Integration) {
  const clientId = requireEnv("STRAVA_CLIENT_ID")
  const clientSecret = requireEnv("STRAVA_CLIENT_SECRET")
  if (!integration.refresh_token) throw new Error(`No refresh_token for athlete ${integration.account_key}`)

  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: integration.refresh_token,
    }),
  })
  const data = await res.json() as {
    access_token?: string
    refresh_token?: string
    expires_at?: number
    message?: string
    errors?: unknown
  }
  if (!res.ok || !data.access_token) {
    throw new Error(data.message ?? `Strava refresh ${res.status}`)
  }
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? integration.refresh_token,
    expiresAt: data.expires_at
      ? new Date(data.expires_at * 1000).toISOString()
      : new Date(Date.now() + 3600_000).toISOString(),
  }
}

async function ensureAccessToken(
  db: ReturnType<typeof createClient>,
  integration: Integration,
): Promise<string> {
  const expires = integration.expires_at ? Date.parse(integration.expires_at) : 0
  if (integration.access_token && expires > Date.now() + 60_000) {
    return integration.access_token
  }
  const next = await refreshAccessToken(integration)
  await db
    .from("integrations")
    .update({
      access_token: next.accessToken,
      refresh_token: next.refreshToken,
      expires_at: next.expiresAt,
    })
    .eq("id", integration.id)
  integration.access_token = next.accessToken
  integration.refresh_token = next.refreshToken
  integration.expires_at = next.expiresAt
  return next.accessToken
}

async function fetchActivity(accessToken: string, activityId: number): Promise<StravaActivity> {
  const res = await fetch(`https://www.strava.com/api/v3/activities/${activityId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  const data = await res.json() as StravaActivity & { message?: string }
  if (!res.ok) throw new Error(data.message ?? `activity ${res.status}`)
  return data
}

async function handleActivityEvent(
  db: ReturnType<typeof createClient>,
  event: StravaEvent,
) {
  if (event.object_type !== "activity") return { skipped: "not_activity" }
  if (event.aspect_type !== "create" && event.aspect_type !== "update") {
    return { skipped: "aspect" }
  }
  if (!event.object_id || !event.owner_id) return { skipped: "missing_ids" }

  const { data: integration, error: intErr } = await db
    .from("integrations")
    .select("id, household_id, account_key, access_token, refresh_token, expires_at, meta")
    .eq("provider", PROVIDER)
    .eq("account_key", String(event.owner_id))
    .maybeSingle()

  if (intErr) throw new Error(intErr.message)
  if (!integration) return { skipped: "unknown_athlete", owner_id: event.owner_id }

  const row = integration as Integration
  const memberId = typeof row.meta?.member_id === "string" ? row.meta.member_id : null
  if (!memberId) return { skipped: "no_member_id", integration_id: row.id }

  const accessToken = await ensureAccessToken(db, row)
  const activity = await fetchActivity(accessToken, event.object_id)
  const kind = mapKind(activity.sport_type ?? activity.type)
  if (!kind) return { skipped: "non_cardio", type: activity.sport_type ?? activity.type }

  const seconds = activity.moving_time ?? activity.elapsed_time ?? 0
  const minutes = Math.max(1, Math.min(600, Math.round(seconds / 60)))
  const distanceMi = activity.distance != null
    ? Math.round((activity.distance / 1609.344) * 100) / 100
    : null
  const date = localDate(activity.start_date_local)

  const { data: imported, error: rpcErr } = await db.rpc("import_strava_activity", {
    p_member: memberId,
    p_external_id: String(activity.id ?? event.object_id),
    p_kind: kind,
    p_title: activity.name ?? kind,
    p_minutes: minutes,
    p_distance_mi: distanceMi,
    p_date: date,
  })

  if (rpcErr) throw new Error(rpcErr.message)
  return { imported }
}

async function handleDeauthorize(
  db: ReturnType<typeof createClient>,
  event: StravaEvent,
) {
  if (event.object_type !== "athlete" || event.aspect_type !== "update") return { skipped: "not_deauth" }
  if (!event.updates || event.updates.authorized !== "false") return { skipped: "not_deauth" }
  if (!event.owner_id) return { skipped: "missing_owner" }

  const { error } = await db
    .from("integrations")
    .update({ access_token: null, refresh_token: null, expires_at: null })
    .eq("provider", PROVIDER)
    .eq("account_key", String(event.owner_id))

  if (error) throw new Error(error.message)
  return { deauthorized: event.owner_id }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    // Strava hub challenge (subscription create / validate).
    if (req.method === "GET") {
      const url = new URL(req.url)
      const mode = url.searchParams.get("hub.mode")
      const token = url.searchParams.get("hub.verify_token")
      const challenge = url.searchParams.get("hub.challenge")
      const expected = requireEnv("STRAVA_VERIFY_TOKEN")
      if (mode === "subscribe" && token === expected && challenge) {
        return json({ "hub.challenge": challenge })
      }
      return json({ error: "forbidden" }, 403)
    }

    if (req.method !== "POST") {
      return json({ error: "method_not_allowed" }, 405)
    }

    const event = await req.json() as StravaEvent
    const db = createClient(
      requireEnv("SUPABASE_URL"),
      requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
      { auth: { persistSession: false, autoRefreshToken: false } },
    )

    // Always 200 quickly for Strava; do the work before responding so Deno doesn't kill the isolate.
    let result: unknown
    if (event.object_type === "athlete") {
      result = await handleDeauthorize(db, event)
    } else {
      result = await handleActivityEvent(db, event)
    }
    return json({ ok: true, result })
  } catch (e) {
    console.error(e)
    // Still 200 so Strava does not retry forever on permanent config errors;
    // log the failure for ops. Transient failures can be re-synced via a future backfill.
    return json({ ok: false, error: e instanceof Error ? e.message : String(e) }, 200)
  }
})
