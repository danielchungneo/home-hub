import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2"

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-bathroom-token",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
}

const MAX_IMAGE_BYTES = 2_000_000
const MAX_SIGNATURE = 80
const MAX_COMMENT = 500
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type DoodleRow = {
  id: string
  image_path: string
  signature: string
  rating: number
  comment: string | null
  created_at: string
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

function adminClient() {
  return createClient(requireEnv("SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function normalizeToken(raw: string | null) {
  const token = raw?.trim() || ""
  if (!token || !UUID_RE.test(token)) return null
  return token
}

async function resolveHousehold(admin: SupabaseClient, token: string | null) {
  const normalized = normalizeToken(token)
  if (!normalized) return null
  const { data, error } = await admin
    .from("households")
    .select("id, name, bathroom_art_token")
    .eq("bathroom_art_token", normalized)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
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

async function signedImageUrl(admin: SupabaseClient, path: string | null) {
  if (!path) return null
  const { data, error } = await admin.storage.from("bathroom-doodles").createSignedUrl(path, 60 * 60 * 24)
  if (error) return null
  return data.signedUrl
}

function doodlePayload(row: DoodleRow, imageUrl: string | null) {
  return {
    id: row.id,
    signature: row.signature,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
    imageUrl,
  }
}

async function readSubmitBody(req: Request): Promise<{
  signature: string
  rating: number
  comment: string | null
  bytes: Uint8Array
  contentType: string
} | { error: string; status: number }> {
  const contentType = req.headers.get("content-type") || ""

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData()
    const signature = String(form.get("signature") || "").trim()
    const rating = Number(form.get("rating"))
    const commentRaw = String(form.get("comment") || "").trim() || null
    const file = form.get("image")
    if (!(file instanceof File)) return { error: "Missing image file", status: 400 }
    if (!file.type.startsWith("image/")) return { error: "Image must be png/jpeg/webp", status: 400 }
    const bytes = new Uint8Array(await file.arrayBuffer())
    return {
      signature,
      rating,
      comment: commentRaw,
      bytes,
      contentType: file.type.split(";")[0] || "image/jpeg",
    }
  }

  const body = await req.json() as {
    dataUrl?: string
    signature?: string
    rating?: number
    comment?: string | null
  }
  const signature = body.signature?.trim() ?? ""
  const rating = Number(body.rating)
  const commentRaw = body.comment?.trim() || null
  if (!body.dataUrl?.startsWith("data:image/")) {
    return { error: "Provide a dataUrl image of the doodle", status: 400 }
  }
  const decoded = decodeDataUrl(body.dataUrl)
  if (!decoded) return { error: "Invalid image data (png/jpeg/webp only)", status: 400 }
  return {
    signature,
    rating,
    comment: commentRaw,
    bytes: decoded.bytes,
    contentType: decoded.contentType,
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })

  try {
    const admin = adminClient()
    const url = new URL(req.url)
    const action = url.searchParams.get("action") || "list"
    const token = req.headers.get("x-bathroom-token") || url.searchParams.get("token")
    const household = await resolveHousehold(admin, token)
    if (!household) return json({ error: "Invalid bathroom art token" }, 401)

    if (req.method === "GET" && action === "list") {
      const { data, error } = await admin
        .from("bathroom_doodles")
        .select("id, image_path, signature, rating, comment, created_at")
        .eq("household_id", household.id)
        .order("created_at", { ascending: false })
        .limit(100)
      if (error) throw new Error(error.message)

      const rows = (data ?? []) as DoodleRow[]
      const doodles = await Promise.all(
        rows.map(async (row) => doodlePayload(row, await signedImageUrl(admin, row.image_path))),
      )
      return json({
        household: { id: household.id, name: household.name },
        doodles,
      })
    }

    if (req.method === "POST" && action === "submit") {
      const parsed = await readSubmitBody(req)
      if ("error" in parsed) return json({ error: parsed.error }, parsed.status)

      if (!parsed.signature || parsed.signature.length > MAX_SIGNATURE) {
        return json({ error: `Signature required (1–${MAX_SIGNATURE} characters)` }, 400)
      }
      if (!Number.isInteger(parsed.rating) || parsed.rating < 1 || parsed.rating > 5) {
        return json({ error: "Rating must be an integer from 1 to 5" }, 400)
      }
      if (parsed.comment && parsed.comment.length > MAX_COMMENT) {
        return json({ error: `Comment max ${MAX_COMMENT} characters` }, 400)
      }
      if (parsed.bytes.byteLength > MAX_IMAGE_BYTES) {
        return json({ error: "Image too large (max 2MB)" }, 400)
      }
      if (!parsed.contentType.startsWith("image/")) {
        return json({ error: "Image must be png/jpeg/webp" }, 400)
      }

      const doodleId = crypto.randomUUID()
      const imagePath = `${household.id}/${doodleId}.${extForContentType(parsed.contentType)}`
      const { error: uploadError } = await admin.storage.from("bathroom-doodles").upload(imagePath, parsed.bytes, {
        contentType: parsed.contentType,
        upsert: false,
      })
      if (uploadError) throw new Error(uploadError.message)

      const { data, error } = await admin
        .from("bathroom_doodles")
        .insert({
          id: doodleId,
          household_id: household.id,
          image_path: imagePath,
          signature: parsed.signature,
          rating: parsed.rating,
          comment: parsed.comment,
        })
        .select("id, image_path, signature, rating, comment, created_at")
        .single()
      if (error) throw new Error(error.message)

      const row = data as DoodleRow
      return json({
        doodle: doodlePayload(row, await signedImageUrl(admin, row.image_path)),
      })
    }

    return json({ error: `Unsupported ${req.method} ${action}` }, 405)
  } catch (err) {
    console.error(err)
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})
