import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2"

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-bathroom-token, x-bathroom-guest-id",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
}

const MAX_IMAGE_BYTES = 2_000_000
const MAX_DISPLAY_NAME = 80
const MAX_TEXT = 120
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const RESERVATION_MS = 5 * 60 * 1000
const ACTIVE_GAME_CAP = 5
const BUCKET = "bathroom-doodles"

type GameType = "porcelain_picasso" | "toilet_telephone"
type GameStatus = "active" | "completed" | "hidden"
type ContributionType = "text" | "drawing"
type PicassoSection = "head" | "torso" | "legs"

type Household = { id: string; name: string; bathroom_art_token: string }

type GameRow = {
  id: string
  household_id: string
  type: GameType
  status: GameStatus
  current_turn: number
  total_turns: number
  composite_image_path: string | null
  created_at: string
  updated_at: string
  completed_at: string | null
}

type TurnRow = {
  id: string
  game_id: string
  turn_index: number
  guest_id: string
  display_name: string
  contribution_type: ContributionType
  section: PicassoSection | null
  text_content: string | null
  drawing_image_path: string | null
  idempotency_key: string
  created_at: string
}

type ReservationRow = {
  game_id: string
  turn_index: number
  guest_id: string
  reservation_token: string
  expires_at: string
  renewed_at: string
}

type GuestRow = {
  id: string
  household_id: string
  display_name: string
  created_at: string
  updated_at: string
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

function normalizeDisplayName(raw: string | null | undefined) {
  const name = raw?.trim() || ""
  if (!name || name.length > MAX_DISPLAY_NAME) return null
  return name
}

function isGameType(value: unknown): value is GameType {
  return value === "porcelain_picasso" || value === "toilet_telephone"
}

function totalTurnsFor(type: GameType) {
  return type === "porcelain_picasso" ? 3 : 6
}

function picassoSection(turnIndex: number): PicassoSection | null {
  if (turnIndex === 1) return "head"
  if (turnIndex === 2) return "torso"
  if (turnIndex === 3) return "legs"
  return null
}

function contributionTypeFor(type: GameType, turnIndex: number): ContributionType {
  if (type === "porcelain_picasso") return "drawing"
  return turnIndex % 2 === 1 ? "text" : "drawing"
}

function leaseExpiry(from = Date.now()) {
  return new Date(from + RESERVATION_MS).toISOString()
}

function isReservationActive(row: ReservationRow | null | undefined, now = Date.now()) {
  if (!row) return false
  return new Date(row.expires_at).getTime() > now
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
  return data as Household | null
}

async function signedImageUrl(admin: SupabaseClient, path: string | null) {
  if (!path) return null
  const { data, error } = await admin.storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24)
  if (error) return null
  return data.signedUrl
}

function extForContentType(contentType: string) {
  if (contentType.includes("jpeg")) return "jpg"
  if (contentType.includes("webp")) return "webp"
  return "png"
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

async function ensureGuest(
  admin: SupabaseClient,
  householdId: string,
  guestId: string,
  displayName?: string | null,
): Promise<GuestRow> {
  const { data: existing, error: existingError } = await admin
    .from("bathroom_guests")
    .select("id, household_id, display_name, created_at, updated_at")
    .eq("household_id", householdId)
    .eq("id", guestId)
    .maybeSingle()
  if (existingError) throw new Error(existingError.message)

  const nextName = normalizeDisplayName(displayName ?? undefined)
  if (existing) {
    if (nextName && nextName !== existing.display_name) {
      const { data, error } = await admin
        .from("bathroom_guests")
        .update({ display_name: nextName, updated_at: new Date().toISOString() })
        .eq("household_id", householdId)
        .eq("id", guestId)
        .select("id, household_id, display_name, created_at, updated_at")
        .single()
      if (error) throw new Error(error.message)
      return data as GuestRow
    }
    return existing as GuestRow
  }

  const name = nextName || "Anonymous Artist"
  const { data, error } = await admin
    .from("bathroom_guests")
    .insert({
      id: guestId,
      household_id: householdId,
      display_name: name,
      updated_at: new Date().toISOString(),
    })
    .select("id, household_id, display_name, created_at, updated_at")
    .single()
  if (error) throw new Error(error.message)
  return data as GuestRow
}

async function expireReservations(admin: SupabaseClient, householdId: string) {
  const { data: games, error: gamesError } = await admin
    .from("bathroom_games")
    .select("id")
    .eq("household_id", householdId)
    .eq("status", "active")
  if (gamesError) throw new Error(gamesError.message)
  const ids = (games ?? []).map((g) => g.id as string)
  if (!ids.length) return
  const { error } = await admin
    .from("bathroom_turn_reservations")
    .delete()
    .in("game_id", ids)
    .lt("expires_at", new Date().toISOString())
  if (error) throw new Error(error.message)
}

async function loadActiveGames(admin: SupabaseClient, householdId: string, type: GameType) {
  const { data, error } = await admin
    .from("bathroom_games")
    .select(
      "id, household_id, type, status, current_turn, total_turns, composite_image_path, created_at, updated_at, completed_at",
    )
    .eq("household_id", householdId)
    .eq("type", type)
    .eq("status", "active")
    .order("created_at", { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as GameRow[]
}

async function loadTurns(admin: SupabaseClient, gameId: string) {
  const { data, error } = await admin
    .from("bathroom_game_turns")
    .select(
      "id, game_id, turn_index, guest_id, display_name, contribution_type, section, text_content, drawing_image_path, idempotency_key, created_at",
    )
    .eq("game_id", gameId)
    .order("turn_index", { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as TurnRow[]
}

async function loadReservation(admin: SupabaseClient, gameId: string, turnIndex: number) {
  const { data, error } = await admin
    .from("bathroom_turn_reservations")
    .select("game_id, turn_index, guest_id, reservation_token, expires_at, renewed_at")
    .eq("game_id", gameId)
    .eq("turn_index", turnIndex)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as ReservationRow | null
}

async function upsertReservation(
  admin: SupabaseClient,
  gameId: string,
  turnIndex: number,
  guestId: string,
  existingToken?: string | null,
) {
  const now = new Date().toISOString()
  const expires = leaseExpiry()
  const token = existingToken || crypto.randomUUID()
  const { data, error } = await admin
    .from("bathroom_turn_reservations")
    .upsert(
      {
        game_id: gameId,
        turn_index: turnIndex,
        guest_id: guestId,
        reservation_token: token,
        expires_at: expires,
        renewed_at: now,
      },
      { onConflict: "game_id,turn_index" },
    )
    .select("game_id, turn_index, guest_id, reservation_token, expires_at, renewed_at")
    .single()
  if (error) throw new Error(error.message)
  return data as ReservationRow
}

async function buildPlayContext(
  admin: SupabaseClient,
  game: GameRow,
  reservation: ReservationRow,
  guest: GuestRow,
) {
  const turnIndex = game.current_turn
  const contributionType = contributionTypeFor(game.type, turnIndex)
  const section = game.type === "porcelain_picasso" ? picassoSection(turnIndex) : null
  let previousText: string | null = null
  let previousDrawingUrl: string | null = null

  if (game.type === "toilet_telephone" && turnIndex > 1) {
    const { data: prev, error } = await admin
      .from("bathroom_game_turns")
      .select("contribution_type, text_content, drawing_image_path")
      .eq("game_id", game.id)
      .eq("turn_index", turnIndex - 1)
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (prev?.contribution_type === "text") previousText = prev.text_content
    if (prev?.contribution_type === "drawing") {
      previousDrawingUrl = await signedImageUrl(admin, prev.drawing_image_path)
    }
  }

  return {
    status: "play" as const,
    guest: { id: guest.id, displayName: guest.display_name },
    game: {
      id: game.id,
      type: game.type,
      currentTurn: turnIndex,
      totalTurns: game.total_turns,
    },
    reservation: {
      token: reservation.reservation_token,
      expiresAt: reservation.expires_at,
    },
    turn: {
      index: turnIndex,
      contributionType,
      section,
      previousText,
      previousDrawingUrl,
    },
  }
}

async function publicTurnPayload(admin: SupabaseClient, turn: TurnRow) {
  return {
    turnIndex: turn.turn_index,
    displayName: turn.display_name,
    contributionType: turn.contribution_type,
    section: turn.section,
    textContent: turn.text_content,
    drawingUrl: await signedImageUrl(admin, turn.drawing_image_path),
    createdAt: turn.created_at,
  }
}

async function revealPayload(admin: SupabaseClient, game: GameRow) {
  const turns = await loadTurns(admin, game.id)
  const publicTurns = await Promise.all(turns.map((t) => publicTurnPayload(admin, t)))
  return {
    id: game.id,
    type: game.type,
    status: game.status,
    totalTurns: game.total_turns,
    completedAt: game.completed_at,
    createdAt: game.created_at,
    compositeImageUrl: await signedImageUrl(admin, game.composite_image_path),
    turns: publicTurns,
  }
}

async function claimTurn(
  admin: SupabaseClient,
  household: Household,
  guest: GuestRow,
  type: GameType,
) {
  await expireReservations(admin, household.id)
  const active = await loadActiveGames(admin, household.id, type)
  const now = Date.now()

  for (const game of active) {
    const turns = await loadTurns(admin, game.id)
    if (turns.some((t) => t.guest_id === guest.id)) continue

    const reservation = await loadReservation(admin, game.id, game.current_turn)
    if (isReservationActive(reservation, now) && reservation!.guest_id !== guest.id) continue

    // Own expired or foreign expired reservation can be taken over.
    const claimed = await upsertReservation(
      admin,
      game.id,
      game.current_turn,
      guest.id,
      reservation?.guest_id === guest.id ? reservation.reservation_token : null,
    )
    return buildPlayContext(admin, game, claimed, guest)
  }

  // Same guest already played every in-progress game (or all turns are reserved): wait.
  if (active.length > 0) {
    return {
      status: "wait" as const,
      guest: { id: guest.id, displayName: guest.display_name },
      message:
        "Someone else needs to take the next turn. Check back after another guest visits.",
      type,
    }
  }

  // No active games — start a fresh one (cap reserved for future parallel-play policy).
  if (ACTIVE_GAME_CAP < 1) {
    return {
      status: "wait" as const,
      guest: { id: guest.id, displayName: guest.display_name },
      message: "All games are busy right now. Browse the gallery and try again soon.",
      type,
    }
  }

  const totalTurns = totalTurnsFor(type)
  const { data: created, error } = await admin
    .from("bathroom_games")
    .insert({
      household_id: household.id,
      type,
      status: "active",
      current_turn: 1,
      total_turns: totalTurns,
      updated_at: new Date().toISOString(),
    })
    .select(
      "id, household_id, type, status, current_turn, total_turns, composite_image_path, created_at, updated_at, completed_at",
    )
    .single()
  if (error) throw new Error(error.message)

  const game = created as GameRow
  const reservation = await upsertReservation(admin, game.id, 1, guest.id)
  return buildPlayContext(admin, game, reservation, guest)
}

async function readSubmitBody(req: Request): Promise<
  | {
    gameId: string
    reservationToken: string
    displayName: string
    idempotencyKey: string
    textContent: string | null
    bytes: Uint8Array | null
    contentType: string | null
  }
  | { error: string; status: number }
> {
  const contentType = req.headers.get("content-type") || ""

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData()
    const gameId = String(form.get("gameId") || "").trim()
    const reservationToken = String(form.get("reservationToken") || "").trim()
    const displayName = String(form.get("displayName") || "").trim()
    const idempotencyKey = String(form.get("idempotencyKey") || "").trim()
    const textRaw = String(form.get("textContent") || "").trim()
    const file = form.get("image")
    let bytes: Uint8Array | null = null
    let imageType: string | null = null
    if (file instanceof File) {
      if (!file.type.startsWith("image/")) return { error: "Image must be png/jpeg/webp", status: 400 }
      bytes = new Uint8Array(await file.arrayBuffer())
      imageType = file.type.split(";")[0] || "image/jpeg"
    }
    return {
      gameId,
      reservationToken,
      displayName,
      idempotencyKey,
      textContent: textRaw || null,
      bytes,
      contentType: imageType,
    }
  }

  const body = await req.json() as {
    gameId?: string
    reservationToken?: string
    displayName?: string
    idempotencyKey?: string
    textContent?: string | null
    dataUrl?: string | null
  }

  let bytes: Uint8Array | null = null
  let imageType: string | null = null
  if (body.dataUrl) {
    const decoded = decodeDataUrl(body.dataUrl)
    if (!decoded) return { error: "Invalid image data (png/jpeg/webp only)", status: 400 }
    bytes = decoded.bytes
    imageType = decoded.contentType
  }

  return {
    gameId: body.gameId?.trim() || "",
    reservationToken: body.reservationToken?.trim() || "",
    displayName: body.displayName?.trim() || "",
    idempotencyKey: body.idempotencyKey?.trim() || "",
    textContent: body.textContent?.trim() || null,
    bytes,
    contentType: imageType,
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders })

  try {
    const admin = adminClient()
    const url = new URL(req.url)
    const action = url.searchParams.get("action") || "archive"
    const token = req.headers.get("x-bathroom-token") || url.searchParams.get("token")
    const household = await resolveHousehold(admin, token)
    if (!household) return json({ error: "Invalid bathroom art token" }, 401)

    const guestHeader = normalizeToken(req.headers.get("x-bathroom-guest-id"))

    if (req.method === "POST" && action === "ensureGuest") {
      const body = await req.json().catch(() => ({})) as {
        guestId?: string
        displayName?: string
      }
      const guestId = normalizeToken(body.guestId || guestHeader)
      if (!guestId) return json({ error: "Missing guest id" }, 400)
      const guest = await ensureGuest(admin, household.id, guestId, body.displayName)
      return json({
        guest: { id: guest.id, displayName: guest.display_name },
        household: { id: household.id, name: household.name },
      })
    }

    if (req.method === "POST" && action === "claim") {
      const body = await req.json().catch(() => ({})) as {
        type?: string
        guestId?: string
        displayName?: string
      }
      if (!isGameType(body.type)) return json({ error: "Invalid game type" }, 400)
      const guestId = normalizeToken(body.guestId || guestHeader)
      if (!guestId) return json({ error: "Missing guest id" }, 400)
      const name = normalizeDisplayName(body.displayName)
      if (!name) return json({ error: `Display name required (1–${MAX_DISPLAY_NAME} characters)` }, 400)
      const guest = await ensureGuest(admin, household.id, guestId, name)
      const result = await claimTurn(admin, household, guest, body.type)
      return json(result)
    }

    if (req.method === "POST" && action === "renew") {
      const body = await req.json().catch(() => ({})) as {
        gameId?: string
        reservationToken?: string
        guestId?: string
      }
      const guestId = normalizeToken(body.guestId || guestHeader)
      const gameId = normalizeToken(body.gameId)
      const reservationToken = normalizeToken(body.reservationToken)
      if (!guestId || !gameId || !reservationToken) {
        return json({ error: "Missing reservation details" }, 400)
      }

      const { data: game, error: gameError } = await admin
        .from("bathroom_games")
        .select(
          "id, household_id, type, status, current_turn, total_turns, composite_image_path, created_at, updated_at, completed_at",
        )
        .eq("id", gameId)
        .eq("household_id", household.id)
        .maybeSingle()
      if (gameError) throw new Error(gameError.message)
      if (!game || game.status !== "active") return json({ error: "Game is not active" }, 409)

      const reservation = await loadReservation(admin, gameId, (game as GameRow).current_turn)
      if (
        !reservation
        || reservation.guest_id !== guestId
        || reservation.reservation_token !== reservationToken
      ) {
        return json({ error: "Reservation expired or invalid" }, 409)
      }

      const renewed = await upsertReservation(
        admin,
        gameId,
        (game as GameRow).current_turn,
        guestId,
        reservationToken,
      )
      return json({
        reservation: { token: renewed.reservation_token, expiresAt: renewed.expires_at },
      })
    }

    if (req.method === "POST" && action === "release") {
      const body = await req.json().catch(() => ({})) as {
        gameId?: string
        reservationToken?: string
        guestId?: string
      }
      const guestId = normalizeToken(body.guestId || guestHeader)
      const gameId = normalizeToken(body.gameId)
      const reservationToken = normalizeToken(body.reservationToken)
      if (!guestId || !gameId || !reservationToken) {
        return json({ error: "Missing reservation details" }, 400)
      }

      const { data: game } = await admin
        .from("bathroom_games")
        .select("id, current_turn")
        .eq("id", gameId)
        .eq("household_id", household.id)
        .maybeSingle()
      if (!game) return json({ error: "Game not found" }, 404)

      const reservation = await loadReservation(admin, gameId, game.current_turn as number)
      if (
        reservation
        && reservation.guest_id === guestId
        && reservation.reservation_token === reservationToken
      ) {
        const { error } = await admin
          .from("bathroom_turn_reservations")
          .delete()
          .eq("game_id", gameId)
          .eq("turn_index", game.current_turn)
        if (error) throw new Error(error.message)
      }
      return json({ ok: true })
    }

    if (req.method === "POST" && action === "submit") {
      const guestId = guestHeader
      if (!guestId) return json({ error: "Missing guest id" }, 400)

      const parsed = await readSubmitBody(req)
      if ("error" in parsed) return json({ error: parsed.error }, parsed.status)

      const gameId = normalizeToken(parsed.gameId)
      const reservationToken = normalizeToken(parsed.reservationToken)
      const displayName = normalizeDisplayName(parsed.displayName)
      const idempotencyKey = parsed.idempotencyKey.trim()
      if (!gameId || !reservationToken || !displayName || !idempotencyKey) {
        return json({ error: "Missing submit fields" }, 400)
      }

      const guest = await ensureGuest(admin, household.id, guestId, displayName)

      const { data: existingByKey } = await admin
        .from("bathroom_game_turns")
        .select(
          "id, game_id, turn_index, guest_id, display_name, contribution_type, section, text_content, drawing_image_path, idempotency_key, created_at",
        )
        .eq("game_id", gameId)
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle()
      if (existingByKey) {
        const { data: gameAfter } = await admin
          .from("bathroom_games")
          .select(
            "id, household_id, type, status, current_turn, total_turns, composite_image_path, created_at, updated_at, completed_at",
          )
          .eq("id", gameId)
          .single()
        const completed = (gameAfter as GameRow).status === "completed"
        return json({
          ok: true,
          duplicate: true,
          completed,
          turn: await publicTurnPayload(admin, existingByKey as TurnRow),
          reveal: completed ? await revealPayload(admin, gameAfter as GameRow) : null,
        })
      }

      const { data: gameRaw, error: gameError } = await admin
        .from("bathroom_games")
        .select(
          "id, household_id, type, status, current_turn, total_turns, composite_image_path, created_at, updated_at, completed_at",
        )
        .eq("id", gameId)
        .eq("household_id", household.id)
        .maybeSingle()
      if (gameError) throw new Error(gameError.message)
      const game = gameRaw as GameRow | null
      if (!game || game.status !== "active") return json({ error: "Game is not active" }, 409)

      const reservation = await loadReservation(admin, game.id, game.current_turn)
      if (
        !isReservationActive(reservation)
        || reservation!.guest_id !== guestId
        || reservation!.reservation_token !== reservationToken
      ) {
        return json({ error: "Reservation expired or invalid. Try claiming again." }, 409)
      }

      const { data: priorGuestTurn } = await admin
        .from("bathroom_game_turns")
        .select("id")
        .eq("game_id", game.id)
        .eq("guest_id", guestId)
        .maybeSingle()
      if (priorGuestTurn) return json({ error: "You already contributed to this game" }, 409)

      const contributionType = contributionTypeFor(game.type, game.current_turn)
      const section = game.type === "porcelain_picasso" ? picassoSection(game.current_turn) : null

      let textContent: string | null = null
      let drawingPath: string | null = null

      if (contributionType === "text") {
        textContent = parsed.textContent?.trim() || null
        if (!textContent || textContent.length > MAX_TEXT) {
          return json({ error: `Text required (1–${MAX_TEXT} characters)` }, 400)
        }
      } else {
        if (!parsed.bytes || !parsed.contentType) {
          return json({ error: "Drawing image required" }, 400)
        }
        if (parsed.bytes.byteLength > MAX_IMAGE_BYTES) {
          return json({ error: "Image too large (max 2MB)" }, 400)
        }
        if (parsed.bytes.byteLength < 32) {
          return json({ error: "Drawing looks empty" }, 400)
        }
        const ext = extForContentType(parsed.contentType)
        drawingPath =
          `${household.id}/games/${game.id}/turn-${game.current_turn}.${ext}`
        const { error: uploadError } = await admin.storage.from(BUCKET).upload(
          drawingPath,
          parsed.bytes,
          { contentType: parsed.contentType, upsert: false },
        )
        if (uploadError) throw new Error(uploadError.message)
      }

      const turnId = crypto.randomUUID()
      const { data: turnData, error: turnError } = await admin
        .from("bathroom_game_turns")
        .insert({
          id: turnId,
          game_id: game.id,
          turn_index: game.current_turn,
          guest_id: guestId,
          display_name: guest.display_name,
          contribution_type: contributionType,
          section,
          text_content: textContent,
          drawing_image_path: drawingPath,
          idempotency_key: idempotencyKey,
        })
        .select(
          "id, game_id, turn_index, guest_id, display_name, contribution_type, section, text_content, drawing_image_path, idempotency_key, created_at",
        )
        .single()
      if (turnError) {
        if (drawingPath) {
          await admin.storage.from(BUCKET).remove([drawingPath]).catch(() => {})
        }
        if (/duplicate|unique/i.test(turnError.message)) {
          return json({ error: "This turn was already submitted" }, 409)
        }
        throw new Error(turnError.message)
      }

      await admin
        .from("bathroom_turn_reservations")
        .delete()
        .eq("game_id", game.id)
        .eq("turn_index", game.current_turn)

      const isFinal = game.current_turn >= game.total_turns
      const nowIso = new Date().toISOString()
      const { data: updatedGame, error: updateError } = await admin
        .from("bathroom_games")
        .update(
          isFinal
            ? {
              status: "completed",
              completed_at: nowIso,
              updated_at: nowIso,
            }
            : {
              current_turn: game.current_turn + 1,
              updated_at: nowIso,
            },
        )
        .eq("id", game.id)
        .eq("status", "active")
        .select(
          "id, household_id, type, status, current_turn, total_turns, composite_image_path, created_at, updated_at, completed_at",
        )
        .single()
      if (updateError) throw new Error(updateError.message)

      return json({
        ok: true,
        duplicate: false,
        completed: isFinal,
        turn: await publicTurnPayload(admin, turnData as TurnRow),
        reveal: isFinal ? await revealPayload(admin, updatedGame as GameRow) : null,
        progress: {
          currentTurn: isFinal ? game.total_turns : (updatedGame as GameRow).current_turn,
          totalTurns: game.total_turns,
        },
      })
    }

    if (req.method === "GET" && action === "reveal") {
      const gameId = normalizeToken(url.searchParams.get("gameId"))
      if (!gameId) return json({ error: "Missing gameId" }, 400)
      const { data, error } = await admin
        .from("bathroom_games")
        .select(
          "id, household_id, type, status, current_turn, total_turns, composite_image_path, created_at, updated_at, completed_at",
        )
        .eq("id", gameId)
        .eq("household_id", household.id)
        .maybeSingle()
      if (error) throw new Error(error.message)
      const game = data as GameRow | null
      if (!game || game.status === "hidden") return json({ error: "Game not found" }, 404)
      if (game.status !== "completed") {
        return json({ error: "Game is still in progress" }, 409)
      }
      return json({ game: await revealPayload(admin, game) })
    }

    if (req.method === "GET" && action === "archive") {
      const typeParam = url.searchParams.get("type")
      const typeFilter = isGameType(typeParam) ? typeParam : null
      let query = admin
        .from("bathroom_games")
        .select(
          "id, household_id, type, status, current_turn, total_turns, composite_image_path, created_at, updated_at, completed_at",
        )
        .eq("household_id", household.id)
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(50)
      if (typeFilter) query = query.eq("type", typeFilter)
      const { data, error } = await query
      if (error) throw new Error(error.message)

      const games = await Promise.all(
        ((data ?? []) as GameRow[]).map(async (game) => {
          const turns = await loadTurns(admin, game.id)
          const previewTurn = turns.find((t) => t.drawing_image_path) || turns[0]
          return {
            id: game.id,
            type: game.type,
            completedAt: game.completed_at,
            createdAt: game.created_at,
            totalTurns: game.total_turns,
            artistCount: turns.length,
            compositeImageUrl: await signedImageUrl(admin, game.composite_image_path),
            previewImageUrl: previewTurn?.drawing_image_path
              ? await signedImageUrl(admin, previewTurn.drawing_image_path)
              : null,
            previewText: previewTurn?.text_content ?? null,
            artists: turns.map((t) => t.display_name),
          }
        }),
      )

      return json({
        household: { id: household.id, name: household.name },
        games,
      })
    }

    return json({ error: `Unsupported ${req.method} ${action}` }, 405)
  } catch (err) {
    console.error(err)
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})
