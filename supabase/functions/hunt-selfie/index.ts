import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2"

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-device-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

const MAX_IMAGE_BYTES = 2_000_000
const SELFIE_COMMENT = "Selfie with Moose"
const DEVICE_TOKEN_RE = /^[a-f0-9]{32,80}$/i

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

function adminClient() {
  return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function decodeDataUrl(dataUrl: string): { bytes: Uint8Array; contentType: string } | null {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp))(?:;charset=[^;,]+)?;base64,(.+)$/i)
  if (!match) return null
  const contentType = match[1]!.toLowerCase().replace("image/jpg", "image/jpeg")
  try {
    const binary = atob(match[2]!.replace(/\s/g, ""))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return { bytes, contentType }
  } catch {
    return null
  }
}

function extForContentType(contentType: string) {
  if (contentType.includes("jpeg")) return "jpg"
  if (contentType.includes("webp")) return "webp"
  return "png"
}

async function resolveHuntPlayer(admin: SupabaseClient, deviceToken: string) {
  const { data: player, error: playerErr } = await admin
    .from("hunt_session_players")
    .select("id, name, session_id, device_token")
    .eq("device_token", deviceToken)
    .maybeSingle()
  if (playerErr) throw new Error(playerErr.message)
  if (!player) return { error: "nojoin" as const }

  const { data: session, error: sessionErr } = await admin
    .from("hunt_sessions")
    .select("id, status, step, phase, hunt_id, household_id")
    .eq("id", player.session_id)
    .maybeSingle()
  if (sessionErr) throw new Error(sessionErr.message)
  if (!session) return { error: "nojoin" as const }
  if (session.status !== "running" && session.status !== "paused") {
    return { error: session.status as string }
  }

  const { data: step, error: stepErr } = await admin
    .from("hunt_steps")
    .select("n, type")
    .eq("hunt_id", session.hunt_id)
    .eq("n", session.step)
    .maybeSingle()
  if (stepErr) throw new Error(stepErr.message)
  if (!step || step.type !== "treasure" || session.phase !== "a") {
    return { error: "wrong_step" as const }
  }

  return { player, session }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405)

  try {
    const admin = adminClient()
    const headerToken = req.headers.get("x-device-token")?.trim() || ""
    let deviceToken = DEVICE_TOKEN_RE.test(headerToken) ? headerToken : ""

    const contentType = req.headers.get("content-type") || ""
    let imageBytes: Uint8Array
    let imageType: string

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData()
      if (!deviceToken) {
        const fromForm = String(form.get("deviceToken") || "").trim()
        if (DEVICE_TOKEN_RE.test(fromForm)) deviceToken = fromForm
      }
      const file = form.get("image")
      if (!(file instanceof File)) return json({ error: "Missing image file" }, 400)
      if (!file.type.startsWith("image/")) return json({ error: "Image must be png/jpeg/webp" }, 400)
      imageBytes = new Uint8Array(await file.arrayBuffer())
      imageType = file.type.split(";")[0] || "image/jpeg"
    } else {
      const body = await req.json() as { dataUrl?: string; deviceToken?: string }
      if (!deviceToken && body.deviceToken && DEVICE_TOKEN_RE.test(body.deviceToken)) {
        deviceToken = body.deviceToken
      }
      if (!body.dataUrl?.startsWith("data:image/")) {
        return json({ error: "Provide a dataUrl image of the selfie" }, 400)
      }
      const decoded = decodeDataUrl(body.dataUrl)
      if (!decoded) return json({ error: "Invalid image data (png/jpeg/webp only)" }, 400)
      imageBytes = decoded.bytes
      imageType = decoded.contentType
    }

    if (!deviceToken) return json({ ok: false, reason: "nojoin" }, 200)
    if (imageBytes.byteLength > MAX_IMAGE_BYTES) {
      return json({ error: "Image too large (max 2MB)" }, 400)
    }

    const resolved = await resolveHuntPlayer(admin, deviceToken)
    if ("error" in resolved) {
      return json({ ok: false, reason: resolved.error }, 200)
    }

    const { player, session } = resolved
    const doodleId = crypto.randomUUID()
    const imagePath = `${session.household_id}/hunt/${session.id}/${player.id}.${extForContentType(imageType)}`

    const { error: uploadError } = await admin.storage.from("bathroom-doodles").upload(imagePath, imageBytes, {
      contentType: imageType,
      upsert: true,
    })
    if (uploadError) throw new Error(uploadError.message)

    const signature = `Bone Heist · ${String(player.name || "Hunter").slice(0, 60)}`
    const { error: insertError } = await admin.from("bathroom_doodles").insert({
      id: doodleId,
      household_id: session.household_id,
      image_path: imagePath,
      signature,
      rating: 3,
      comment: SELFIE_COMMENT,
    })
    if (insertError) throw new Error(insertError.message)

    const { data: advanced, error: rpcError } = await admin.rpc("hunt_puzzle_solved", {
      p_device_token: deviceToken,
      p_step: session.step,
      p_phase: "a",
    })
    if (rpcError) throw new Error(rpcError.message)

    return json(advanced ?? { ok: true })
  } catch (err) {
    console.error(err)
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})
