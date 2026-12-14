// Supabase Edge Function: drinks of the week (one cocktail + one mocktail).
//   POST {} with the service-role key → mixes this week's drinks for every household missing them (pg_cron, Sunday)
//   POST {} from a signed-in kiosk/phone → mixes them for the caller's household if this week's are missing
// Env: OPENAI_API_KEY, DRINKS_MODEL (falls back to COACH_MODEL, then gpt-4o-mini; must support Structured Outputs),
//      SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const db = createClient(Deno.env.get('SUPABASE_URL')!, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const drinksModel = () => Deno.env.get('DRINKS_MODEL') || Deno.env.get('COACH_MODEL') || 'gpt-4o-mini'

type Kind = 'cocktail' | 'mocktail'
const KINDS: Kind[] = ['cocktail', 'mocktail']
const GLASSES = ['coupe', 'rocks', 'highball', 'wine', 'mug'] as const
/** Used only when the model's color isn't a valid hex. */
const FALLBACK_COLOR: Record<Kind, string> = { cocktail: '#D9A441', mocktail: '#E58C8A' }
const COCKTAIL_BASES = ['gin', 'tequila', 'bourbon', 'rum', 'vodka', 'mezcal', 'sparkling wine', 'rye whiskey', 'aperitivo']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    let householdIds: string[]
    if (token && token === SERVICE_KEY) {
      const { data, error } = await db.from('households').select('id')
      if (error) throw error
      householdIds = (data ?? []).map((h) => h.id)
    } else {
      const householdId = await callerHousehold(token)
      if (!householdId) return json({ error: 'Unauthorized' }, 401)
      householdIds = [householdId]
    }

    // One household failing never blocks the others.
    const results = await Promise.allSettled(householdIds.map(mixFor))
    return json({
      results: results.map((r, i) => ({
        householdId: householdIds[i],
        ok: r.status === 'fulfilled',
        mixed: r.status === 'fulfilled' ? r.value : undefined,
        error: r.status === 'rejected' ? String(r.reason) : undefined,
      })),
    })
  } catch (e) {
    return json({ error: String(e) }, 500)
  }
})

async function callerHousehold(token: string) {
  if (!token) return null
  const { data: userData, error } = await db.auth.getUser(token)
  if (error || !userData.user) return null
  const { data: profile } = await db.from('profiles').select('household_id').eq('id', userData.user.id).maybeSingle()
  return profile?.household_id ?? null
}

/** Mixes this week's drinks unless both already exist. Returns whether anything was written. */
async function mixFor(householdId: string) {
  const { data: household } = await db.from('households').select('timezone, location_lat').eq('id', householdId).single()
  const tz = household?.timezone || 'America/New_York'
  const week = weekOf(tz)
  const { data: existing } = await db.from('weekly_drinks').select('kind').eq('household_id', householdId).eq('week_of', week)
  const missing = KINDS.filter((k) => !(existing ?? []).some((e) => e.kind === k))
  if (!missing.length) return false

  const history = await drinkHistory(householdId, week)
  const month = new Intl.DateTimeFormat('en-US', { timeZone: tz, month: 'long' }).format(new Date())
  const ctx: Context = {
    month,
    hemisphere: (household?.location_lat ?? 1) < 0 ? 'southern' : 'northern',
    suggestedBase: COCKTAIL_BASES[Math.floor(Math.random() * COCKTAIL_BASES.length)],
    ...history,
  }

  let drinks = await askBartender(ctx)
  if (hasAlcohol(drinks.mocktail)) drinks = await askBartender({ ...ctx, retryNote: 'The last mocktail contained alcohol. Use zero alcohol: no spirits, wine, beer, liqueurs or bitters.' })
  if (hasAlcohol(drinks.mocktail)) throw new Error('Mocktail contained alcohol twice')

  const model = drinksModel()
  const rows = missing.map((kind) => ({ household_id: householdId, week_of: week, kind, drink: drinks[kind], model }))
  // ignoreDuplicates: a double tap on the kiosk can race the cron; the first one wins.
  const { error } = await db.from('weekly_drinks').upsert(rows, { onConflict: 'household_id,week_of,kind', ignoreDuplicates: true })
  if (error) throw error
  return true
}

/** Sunday (yyyy-mm-dd) that starts the household-local week, matching the kiosk's startOfWeek(). */
function weekOf(tz: string) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const d = new Date(`${ymd}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - d.getUTCDay())
  return d.toISOString().slice(0, 10)
}

type Context = {
  month: string
  hemisphere: 'northern' | 'southern'
  suggestedBase: string
  recent: string[]
  liked: string[]
  disliked: string[]
  inRecipeBox: string[]
  retryNote?: string
}

async function drinkHistory(householdId: string, week: string) {
  const since = new Date(`${week}T00:00:00Z`)
  since.setUTCDate(since.getUTCDate() - 7 * 26)
  const [{ data: past }, { data: saved }] = await Promise.all([
    db.from('weekly_drinks').select('kind, drink, verdict, week_of')
      .eq('household_id', householdId).gte('week_of', since.toISOString().slice(0, 10)).order('week_of', { ascending: false }),
    db.from('recipes').select('title').eq('household_id', householdId).contains('tags', ['Drink']).limit(60),
  ])
  const label = (p: { kind: string; drink: { title?: string } }) => `${p.drink?.title ?? 'Untitled'} (${p.kind})`
  const P = past ?? []
  return {
    recent: P.map(label),
    liked: P.filter((p) => p.verdict === 'liked').map(label),
    disliked: P.filter((p) => p.verdict === 'disliked').map(label),
    inRecipeBox: (saved ?? []).map((r) => r.title),
  }
}

const SYSTEM = `You are the bartender for a family's kitchen hub. Each week you create one cocktail and one mocktail for the household to make at home.
Rules:
- Home-bar friendly: ingredients from a regular grocery or liquor store, at most 8 ingredients each, no special equipment beyond a shaker, muddler or blender.
- The mocktail is fully alcohol-free (no spirits, wine, beer, liqueurs, bitters or "non-alcoholic spirits") and appealing to kids and adults. It is its own drink, not a watered-down copy of the cocktail.
- Where it fits naturally, let the two drinks share one ingredient (a syrup, fruit or herb) so one shopping trip covers both.
- Lean seasonal for the month and hemisphere given.
- Never repeat or closely copy a drink from "recent" or "inRecipeBox". Steer away from the style and flavors of anything in "disliked"; lean toward what's in "liked".
- Quantities: qty is a number (use 0 for "to taste" or garnish without an amount); unit is short (oz, cup, tbsp, tsp, dash, sprig, slice, wedge, leaf) or "" when none. Ice is not an ingredient line; say it in the steps.
- Default to 2 servings. prepMin includes any syrup or infusion time.
- Steps are short and imperative for a wall-mounted screen, at most 6. Put a wait (steeping, chilling) in timerMin; otherwise null. tip is one short helpful note or null.
- title is short and inviting (at most 4 words). blurb is one sentence on how it tastes, under 110 characters.
- color is the finished drink's color as a hex like #E8A33D.`

function userMessage(ctx: Context) {
  return JSON.stringify({
    month: ctx.month,
    hemisphere: ctx.hemisphere,
    cocktailBaseIdea: `${ctx.suggestedBase} (a suggestion; pick another base if it fits the week better)`,
    recent: ctx.recent,
    liked: ctx.liked,
    disliked: ctx.disliked,
    inRecipeBox: ctx.inRecipeBox,
    ...(ctx.retryNote ? { note: ctx.retryNote } : {}),
  })
}

const DRINK_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'blurb', 'glass', 'color', 'servings', 'prepMin', 'ingredients', 'steps'],
  properties: {
    title: { type: 'string' },
    blurb: { type: 'string' },
    glass: { type: 'string', enum: GLASSES },
    color: { type: 'string' },
    servings: { type: 'integer' },
    prepMin: { type: 'integer' },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['qty', 'unit', 'name'],
        properties: { qty: { type: 'number' }, unit: { type: 'string' }, name: { type: 'string' } },
      },
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['text', 'tip', 'timerMin'],
        properties: { text: { type: 'string' }, tip: { type: ['string', 'null'] }, timerMin: { type: ['integer', 'null'] } },
      },
    },
  },
}

const RESPONSE_SCHEMA = {
  name: 'drinks_of_the_week',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    required: ['cocktail', 'mocktail'],
    properties: { cocktail: DRINK_SCHEMA, mocktail: DRINK_SCHEMA },
  },
}

async function askBartender(ctx: Context) {
  const apiKey = Deno.env.get('OPENAI_API_KEY')
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set')
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: drinksModel(),
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: userMessage(ctx) },
      ],
      response_format: { type: 'json_schema', json_schema: RESPONSE_SCHEMA },
    }),
  })
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`)
  const out = await res.json()
  const msg = out.choices?.[0]?.message
  if (msg?.refusal) throw new Error(`Bartender refused: ${msg.refusal}`)
  if (!msg?.content) throw new Error('Bartender did not return drinks')
  const raw = JSON.parse(msg.content)
  return { cocktail: sanitize(raw.cocktail, 'cocktail'), mocktail: sanitize(raw.mocktail, 'mocktail') }
}

type Ingredient = { qty: number; unit: string; name: string }
type Step = { text: string; tip?: string; timerMin?: number }
type Drink = {
  title: string
  blurb: string
  glass: (typeof GLASSES)[number]
  color: string
  servings: number
  prepMin: number
  ingredients: Ingredient[]
  steps: Step[]
}

/** Clamp and tidy so a bad answer can't break the kiosk cards or the grocery list. */
// deno-lint-ignore no-explicit-any
function sanitize(d: any, kind: Kind): Drink {
  const clamp = (n: unknown, lo: number, hi: number, fallback: number) => {
    const v = Math.round(Number(n))
    return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback
  }
  const text = (s: unknown, max: number) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
  // deno-lint-ignore no-explicit-any
  const ingredients: Ingredient[] = (Array.isArray(d?.ingredients) ? d.ingredients : []).slice(0, 10).map((i: any) => ({
    qty: Math.max(0, Math.round((Number(i?.qty) || 0) * 100) / 100),
    unit: text(i?.unit, 12),
    name: text(i?.name, 60),
  })).filter((i: Ingredient) => i.name && !/^ice( cubes?)?$/i.test(i.name))
  // deno-lint-ignore no-explicit-any
  const steps: Step[] = (Array.isArray(d?.steps) ? d.steps : []).slice(0, 8).map((s: any) => {
    const tip = text(s?.tip, 140)
    const timerMin = s?.timerMin ? clamp(s.timerMin, 1, 240, 0) : 0
    return { text: text(s?.text, 220), ...(tip ? { tip } : {}), ...(timerMin ? { timerMin } : {}) }
  }).filter((s: Step) => s.text)
  if (ingredients.length < 2 || !steps.length) throw new Error(`The ${kind} came back incomplete`)

  const color = /^#[0-9a-f]{6}$/i.test(String(d?.color ?? '')) ? String(d.color).toUpperCase() : FALLBACK_COLOR[kind]
  return {
    title: text(d?.title, 48) || (kind === 'cocktail' ? 'House cocktail' : 'House mocktail'),
    blurb: text(d?.blurb, 140),
    glass: GLASSES.find((g) => g === d?.glass) ?? 'rocks',
    color,
    servings: clamp(d?.servings, 1, 8, 2),
    prepMin: clamp(d?.prepMin, 1, 240, 5),
    ingredients,
    steps,
  }
}

const SPIRITS = /\b(vodka|gin|rum|tequila|mezcal|whiske?y|bourbon|scotch|brandy|cognac|liqueur|vermouth|prosecco|champagne|cava|sake|amaro|aperol|campari|bitters|triple sec|cointreau|kahl[uú]a|schnapps|absinthe)\b/i
const FREE = /\b(non-?alcoholic|alcohol-free|zero-proof|0\.0%?)\b/i

function hasAlcohol(drink: Drink) {
  return drink.ingredients.some(({ name }) => {
    if (FREE.test(name)) return false
    if (SPIRITS.test(name)) return true
    if (/\bwine\b/i.test(name) && !/vinegar/i.test(name)) return true
    // "Cider" stays allowed: in the US it's usually non-alcoholic apple cider.
    return /\b(beer|ale|lager|hard cider)\b/i.test(name) && !/\b(ginger|root|birch)\s+(beer|ale)\b/i.test(name)
  })
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
