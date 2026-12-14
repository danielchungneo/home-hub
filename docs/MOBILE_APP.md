# Home Hub mobile — build prompt

Use this document as the **implementation brief** for `apps/mobile` (Expo). It is written so an agent or developer can scaffold and ship the companion app without rediscovering decisions from the kiosk, GainGang, or product notes.

---

## 0. One-sentence mission

Build an **iPhone + iPad Expo app** that gives the Chung family every useful capability of the wall kiosk, adds **camera-verified strength workouts**, and stays visually and emotionally **Home Hub (Plaster & Paper)** — never GainGang’s visual language.

---

## 1. Non-negotiable rules

### Brand & theme = Home Hub only

- Source of truth: [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md), [`apps/kiosk/src/styles/tokens.css`](../apps/kiosk/src/styles/tokens.css), [`packages/shared/src/colors.ts`](../packages/shared/src/colors.ts).
- Ambient: cool **plaster** (`#E5E3DE`) + quiet **paper** (`#F7F6F3`). Warmth lives in people colors and tactile objects (stickies, tickets, recipe paper) — not purple gradients, glass neon, or dark-mode gaming chrome.
- Fonts: **Newsreader** (display, weight 400) + **Manrope** (body 500/700/800). Load via `expo-font` / `@expo-google-fonts/*` equivalents. Never Inter/Roboto/system-default as the brand face.
- Copy: sentence case, short, warm, uses people’s names. Points are always **stars**. Never ALL-CAPS microcopy.
- Member colors: moss / clay / honey / fjord / plum / pine / berry / sand / ocean / rose. **slate** = Family / Home / Up for grabs only. Defaults: Daniel = moss, Shelby = clay, Noah = honey.
- Tab accents (same as kiosk `TAB_COLOR`): calendar fjord · tasks moss · rewards honey · workout pine · meals clay · recipes plum · lists ocean · jukebox berry · profiles rose · settings slate.
- Iconography: prefer a small custom SVG set (stroke ~2.4, `currentColor`) in the spirit of kiosk `Icon.tsx`. Do **not** make Lucide/emoji the brand look (Lucide is fine as a temporary scaffold only).

### Architecture = GainGang patterns only

Port **structure**, not look:

| Take from GainGang | Do not take |
| --- | --- |
| Expo Router file tree (`(auth)`, `(tabs)`, modal stacks, root gate) | Colors, fonts, dark theme, glass HUD, NativeWind palette |
| Auth context + Supabase + deep-link callback | Gangs, wars, shop/IAP, cosmetics, XP crates |
| TanStack Query provider + `query-keys` factory + domain hooks | Feed / social product |
| Vision Camera → MediaPipe pose → rep/hold counters → session writers | Challenge / gang-war / earn-screen-time session modes as product features |
| EAS dev client + camera plugins + worklets babel order | GainGang splash/icon/assets |

Reference repo (local): `C:\Users\danie\OneDrive\Documents\PersonalProjects\GainGang`.

### Backend = home-hub Supabase only

- Same project, same RLS, same tables the kiosk already uses.
- Client: `@hub/shared` `createHubClient` + AsyncStorage (already stubbed in `apps/mobile/lib/supabase.ts`).
- Stars for plan parts: **only** `rpc('complete_plan_part', …)` (or a future mobile-safe merge RPC). Never invent a parallel points path.
- Do **not** reintroduce GainGang ↔ hub webhooks / `packages/gaingang` / `gaingang-sync` (see [`docs/MOBILE_WORKOUT.md`](./MOBILE_WORKOUT.md)).

### Platforms

- Primary: **iPhone** (portrait) and **iPad** (`supportsTablet: true`).
- Layout: phone = bottom tabs + stacks; iPad = same information architecture with wider gutters, optional split panes for lists/calendar/meals (not a landscape kiosk clone).
- Verified workouts need a **custom native / EAS development client** (Vision Camera + MediaPipe). Expo Go is insufficient for camera verification.

---

## 2. Brand assets & app chrome

### Logo (app icon)

Source: [`assets/home-hub-logo.png`](../assets/home-hub-logo.png).

Mark meaning:

- Thick charcoal **house outline**
- Three dots inside (left→right): **moss / clay / honey** (family)
- Presented on irregular off-white paper with a brass pin in the full mark — **strip paper + pin for the app icon**

Required exports under `apps/mobile/assets/`:

| Asset | Spec |
| --- | --- |
| `icon.png` | 1024×1024. House + three dots centered on plaster `#E5E3DE` (or paper `#F7F6F3`). No thumbtack, no deckled paper edge. Safe margin ~12%. |
| `adaptive-icon.png` | Same mark, transparent or plaster fill; Android `backgroundColor: #E5E3DE`. |
| `splash.png` | Plaster field + house mark + wordmark **Home Hub** in Newsreader if space allows. |
| `favicon.png` | Simplified house + dots. |

`app.json` naming: prefer **"Home Hub"** (slug `home-hub`), scheme `homehub` or `home-hub`. Replace placeholder “Smart Home Hub” / `smarthomehub`.

Splash / status bar: light plaster, dark ink status bar — **not** GainGang dark.

---

## 3. Product: what the app is

**Home Hub mobile** is the pocket companion to the wall kiosk:

- Same household, same members, same stars, same Realtime sync.
- Phone is best for: grocery lists, task checkoffs, reward requests/approvals, calendar edits, recipe import, **verified strength**, remote jukebox control.
- Wall remains best for: idle hangout, sleep clock, cooking display, SoftKeyboard, big object scenes (recipe box, record wall).

Auth model:

```
Person signs in (email/password or OAuth later)
  → profiles.kind = 'person', profiles.household_id = …
  → members.user_id links this auth user to one Member
  → RLS: current_household_id()
```

Parents may still use a **parent PIN** (`verify_parent_pin`) for approve / stock shop / sensitive settings — same household PIN as the kiosk. Prefer authenticated parent session where possible; PIN remains for kid-held phones.

---

## 4. Target information architecture

Mirror GainGang’s **Expo Router** shape; fill screens with Home Hub domains.

```
apps/mobile/
  app/
    _layout.tsx                 # QueryProvider → AuthProvider → Stack; fonts; splash
    index.tsx                   # Gate: session / onboarding / member-link → /(tabs)
    (auth)/
      _layout.tsx
      sign-in.tsx
      sign-up.tsx               # optional; household invite flow may come first
      forgot-password.tsx
    auth/callback.tsx           # OAuth / recovery deep link
    (tabs)/
      _layout.tsx               # Bottom tabs; tab tint wash
      index.tsx                 # Home / Today (hub dashboard)
      tasks.tsx
      lists.tsx
      workout.tsx
      more.tsx                  # Meals, Recipes, Calendar, Rewards, Jukebox, Profiles, Settings
    # Or promote high-traffic tabs as needed:
    # calendar.tsx, rewards.tsx, meals.tsx, recipes.tsx, jukebox.tsx
    verify-session.tsx          # Full-screen camera workout (GainGang: rep-counter)
    log-activity.tsx            # Modal quick log
    cooking/[id].tsx            # Optional companion cooking view
    settings/
      index.tsx
      family.tsx
      coach.tsx
      …
  context/
    auth-context.tsx
    query-client.tsx
    member-context.tsx          # Active household member for “acting as”
  hooks/
    use-members.ts
    use-tasks.ts
    use-lists.ts
    use-rewards.ts
    use-workout.ts
    use-meals.ts
    use-recipes.ts
    use-calendar.ts
    use-jukebox.ts
    use-live.ts                 # Optional Realtime invalidation helper
  lib/
    supabase.ts                 # already exists
    query-keys.ts
    theme/                      # RN tokens mirroring tokens.css
    tabs.ts                     # TAB_COLOR
    rep-counting/               # Ported from GainGang, remapped to hub exercises
  components/
    ui/                         # Button, Panel, Label, Chip, Progress, Star, …
    BlobAvatar/                 # Port or simplify from kiosk
    PersonRail.tsx
    verify/                     # Camera sessions (from GainGang rep-counter/)
  assets/
```

### Recommended tab bar (phone)

Keep 4–5 primary tabs so thumbs stay happy; park the rest under **More**:

| Tab | Color | Role |
| --- | --- | --- |
| Today | slate / member | Greeting, up next, pending tasks, today’s workout chips, star balance |
| Tasks | moss | Daily/weekly + bounties for selected person |
| Lists | ocean | Live grocery / shared lists + cart |
| Workout | pine | Coach plan, cardio log, **Start verified strength** |
| More | — | Rewards, Calendar, Meals, Recipes, Jukebox, Profiles, Settings |

iPad: same tabs; Today / Lists / Calendar / Meals may use master–detail.

---

## 5. Feature parity map (kiosk → mobile)

Implement against kiosk behavior and shared types in `packages/shared`. Prefer reading kiosk hooks under `apps/kiosk/src/data/` and screen folders, then reimplement with Expo patterns.

### 5.1 Today (new for mobile)

- Header: member blob + “Good afternoon, Shelby” + weather if settings have lat/lon.
- Up next (from `events`).
- Today’s open tasks count → Tasks.
- Workout pending dots (cardio / strength) → Workout.
- Star balance → Rewards.
- Quick actions: Open list, Log workout, Claim bounty.

### 5.2 Tasks — [`docs/TASKS.md`](./TASKS.md)

Parity with kiosk Tasks:

- PersonRail (one person at a time).
- Hero: progress, stars today, balance (hide points for members with `earnsPoints: false`).
- Today (daily) + This week (weekly) lists; due pills; claimed bounties gold-edged.
- Bounty board: claim for person.
- Add sheet: library → who → schedule → points.
- Data: `tasks`, `task_templates`, `bounties`, `task_completions`, `points_ledger`.
- Realtime: invalidate on those tables.

### 5.3 Lists

- List rail + live items grouped by aisle (`apps/kiosk/src/lib/lists.ts` aisle colors).
- Check ↔ cart of checked items.
- Share: create/read `list_share_tokens` / `list-share` edge (QR already exists on kiosk; on phone, deep link + share sheet).
- Meal-plan “Add this week’s ingredients” can land here.
- Highest everyday value — ship early.

### 5.4 Rewards — Star Shop

- Wallet: star balance (count-up optional), “saving for” wishlist.
- Aisle filters: Treats / Time off / Family fun.
- Catalog + deal of the week + product sheet (buy → pending redemption).
- Approval queue for parents (PIN or parent account).
- Stock the shop (parent).
- Data: `rewards`, `points_ledger`, `reward_redemptions`, `reward_deals`, `wishlist`.
- Copy always says **stars**; use a Star glyph (kiosk token gold).

### 5.5 Workout — [`docs/WORKOUT_COACH.md`](./WORKOUT_COACH.md) + [`docs/MOBILE_WORKOUT.md`](./MOBILE_WORKOUT.md)

This is the **centerpiece** difference from the kiosk.

#### Kiosk parity (always)

- Show today’s `coach_plans` for the linked member (and parent switcher if allowed).
- Coach note, direction pill, cardio card, strength card.
- Cardio: “I did it” / feel check-in → `complete_plan_part(..., 'cardio', feel)` → **15★**.
- Strength: manual “I did it” remains a valid override → **20★**.
- Swap: `functions.invoke('coach', { mode: 'swap', memberId, reason })`.
- Quick log → `activities` with `source: 'phone'`, no `plan_part`.
- Heat map / streak from recent `activities`.
- Strava: status only on phone (linking may stay CLI/Settings); inbound webhook already awards cardio when eligible.

#### Mobile-owned: verified strength

Port GainGang’s camera stack structurally:

1. `lib/rep-counting/*` (registry, rep-counter, hold-counter, pose normalize, platform gates).
2. `components/verify/*` (or `rep-counter/`) — camera, hold camera, workout session, setup guide.
3. Route `verify-session` as `fullScreenModal` with modes: `workout` | `single` | `onboarding-demo`.

**Hub write path (not GainGang tables):**

```
Camera accepts reps/seconds
  → update coach_plans.plan.strength.exercises[i] progress
      (done / amount / target / unit / externalId — extend shared Exercise when landing)
  → when all required moves met:
      rpc('complete_plan_part', { p_member, p_part: 'strength', p_feel })
  → Realtime updates kiosk checkmarks + Star Shop
```

Plan authorship:

- Prefer a merge helper so mobile upserts **only** `plan.strength` and does not wipe cardio.
- Tag `coach_plans.model` (`coach` | `mobile` | `coach+mobile`) so morning coach can skip replacing mobile strength (see MOBILE_WORKOUT.md coach cron notes).
- If those RPCs were removed after the GainGang prototype, **re-add** `upsert_coach_plan_part` (or equivalent) in a new migration — do not resurrect gaingang webhooks.

Exercise registry: map hub move names (push-up, squat, plank, …) → camera types. Filter by `athlete_profiles.equipment` / limitations.

Trust model: same as GainGang — **client-trusted counts** written as progress; no separate attestation service in v1.

### 5.6 Calendar

- Day / week views; person filter; Up next; event details.
- Data: `events`, `calendar_sources` (Google sync via edge).
- Mobile should **lead on create/edit** where kiosk still stubs “phone only”.
- Weather header via Open-Meteo + household lat/lon (same as kiosk).

### 5.7 Meals & Recipes

- Meals: week board (B/L/D/snack), Family + per-member calendars, pick recipe / sticky write-in, push ingredients to list.
- Recipes: browse, search (OS keyboard), detail, favorite, add to plan, start cooking (companion mode — large type optional; wall remains primary cook display).
- Import: reuse household `import_token` + `recipe-ingest` / `recipe-import` (share sheet / paste URL).
- Course colors: Breakfast=honey, Dinner=clay, Sweets=plum via the same member-token trick.

### 5.8 Jukebox — [`docs/JUKEBOX.md`](./JUKEBOX.md)

- Remote control: favorites, queue, play/pause/skip, speaker picker, kid-friendly toggle (PIN to disable).
- Writes: `jukebox_commands`, reads: `jukebox_state`, `jukebox_queue`, `jukebox_favorites`, `speakers`.
- Search: today kiosk hits Pi **music-agent**; for mobile away-from-home, either expose a secure edge proxy or limit remote to queue/favorites when agent unreachable. Document the network assumption in Settings.

### 5.9 Profiles

- Edit own (or parent: any) name, color, blob avatar.
- Twelve characters: pebble, mochi, sprout, puddle, nib, puff, tater, wisp, dumplin, jam, clover, tufty.
- Port `BlobAvatar` with Reanimated (respect reduced motion).

### 5.10 Settings (parent-aware)

Family CRUD · Workout coach opt-in/goals/equipment/Strava status · Calendars · Music · Weather/location · Parent PIN · Linked member · Sign out.

### 5.11 Explicitly out of scope (v1)

| Kiosk feature | Why skip / defer |
| --- | --- |
| Idle blob hangout + physics | Wall screensaver |
| Sleep dim clock / backlight | Wall power |
| SoftKeyboard | OS keyboard on phone |
| Full cooking as primary display | Companion only |
| Device Wi‑Fi restart | Pi helper |
| Photos slideshow | Future; upload can come earlier |
| House Puzzle | Phone web + kiosk Games tab (`docs/house-puzzle.md`); not in Expo |

---

## 6. Design system on React Native

Do **not** use CSS Modules. Mirror tokens in TypeScript (and optional StyleSheet theme):

```ts
// lib/theme/tokens.ts — values must match apps/kiosk/src/styles/tokens.css
export const colors = {
  bg: '#E5E3DE',
  rail: '#D8D5CE',
  surface: '#F7F6F3',
  surfaceSunken: '#ECEAE5',
  border: '#E0DDD7',
  ink: '#25231F',
  ink2: '#48443E',
  ink3: '#5C5750',
  onInk: '#F7F6F3',
  star: '#F4D58D',
  starGold: '#E0B24F',
  alert: '#B4533A',
  paper: '#FFFDF6',
  // … member deep/tint from THEME_COLOR_HEX
}
```

Rules:

- No raw hex in feature components — import tokens / `THEME_COLOR_HEX`.
- Touch targets ≥ 44pt (prefer 48–56 where primary actions sit).
- One primary ink button per panel.
- Animate transform/opacity (Reanimated). No heavy blur stacks.
- Paper objects (bounty tickets, stickies): sharper radius (~6); chrome: larger radii / pills.
- Tab screens may wash background with that tab’s **tint** (subtle), echoing kiosk AppShell.

Styling approach: StyleSheet or a thin token helper. **Do not adopt GainGang NativeWind class aesthetics.** If NativeWind is used at all, only as a utility layer on Home Hub tokens — never their dark HUD classes.

---

## 7. Data & Realtime contracts

### Shared types (`@hub/shared`)

Use and extend: `Member`, `CoachPlan`, `CardioPlan`, `StrengthPlan`, `Exercise`, `Activity`, `AthleteProfile`, `Task`, `TaskTemplate`, `Bounty`, `Reward`, `LedgerEntry`, `Redemption`, meal/recipe/list/jukebox types.

When verified workouts land, extend `Exercise` (and mappers) with optional:

- `externalId`, `unit: 'reps' | 'seconds' | 'miles'`, `target`, `amount`, `done`

### Tables (household-scoped)

`members`, `tasks`, `task_templates`, `bounties`, `task_completions`, `rewards`, `points_ledger`, `reward_redemptions`, `reward_deals`, `wishlist`, `lists`, `list_items`, `list_share_tokens`, `recipes`, `meal_calendars`, `meal_plan`, `events`, `calendar_sources`, `athlete_profiles`, `activities`, `coach_plans`, `speakers`, `jukebox_*`, `integrations` / `strava_links`, `household_settings`, `profiles`.

### RPCs / edge

| Call | Use |
| --- | --- |
| `complete_plan_part` | Cardio/strength stars |
| `verify_parent_pin` / `set_parent_pin` | Parent gates |
| `coach` function `daily` / `swap` | Plan generation |
| `list-share`, `recipe-import`, `kroger-aisles`, `calendar-sync` | As needed |
| Future `upsert_coach_plan_part` | Mobile strength merge |

### Query + live pattern

- TanStack Query; central `lib/query-keys.ts`.
- Subscribe to `postgres_changes` for the active screen’s tables (see kiosk `data/live.ts`) and invalidate keys — do not reinvent polling.

---

## 8. Verified workout — GainGang port checklist

Copy/adapt from GainGang (paths relative to that repo):

**Must port**

- `lib/rep-counting/**` (entire folder)
- `utils/pose-math.ts` (or equivalent)
- `components/rep-counter/rep-counter-camera.tsx`
- `components/rep-counter/hold-counter-camera.tsx`
- `components/rep-counter/workout-rep-counter-session.tsx` (rewrite save target → hub)
- `components/rep-counter/exercise-setup-guide.tsx`
- `app/rep-counter.tsx` → `app/verify-session.tsx`
- `plugins/with-mediapipe-pose-ios` (+ app.json plugin wiring)
- Babel: `react-native-worklets-core/plugin` **before** `react-native-reanimated/plugin`

**Dependencies** (install with `npx expo install` against current mobile SDK; align versions to Expo docs, using GainGang only as a capability list):

- `react-native-vision-camera`
- `react-native-worklets-core`
- `expo-vision-camera-v4-mediapipe` (Android pose)
- `react-native-mediapipe-pose-plugin` (iOS)
- `react-native-reanimated`, `react-native-worklets`
- `expo-haptics`
- `expo-dev-client`, EAS development profile

**Rewrite**

- Exercise registry names → hub coach plan exercise names.
- Save path → `coach_plans` progress + `complete_plan_part`.
- UI chrome → Plaster & Paper (paper panels, pine tint, ink buttons, Newsreader totals).

**Drop**

- Challenge / gang war / earn screen-time modes.
- Daily-goal / activity_exercises GainGang schema.

Product UX outline:

1. Workout tab → strength card → **Start verified session** (or per-move Verify).
2. Setup guide (framing tips) → camera.
3. Multi-exercise queue from today’s `strength.exercises` (cycles optional).
4. After each move, persist progress; celebrate with soft motion (no neon confetti).
5. When complete → feel check-in → 20★; kiosk updates live.

Also keep **manual complete** for days without camera or unsupported moves.

---

## 9. Auth & onboarding gate

Mirror GainGang’s **gate**, replace product steps:

1. Load fonts / splash.
2. No session → `(auth)/sign-in`.
3. Session but no `members.user_id` link → **Pick who you are** (parent PIN to claim a member) or invite flow.
4. Optional short tour: Today, Lists, Verified workout demo (camera once).
5. Else → `(tabs)`.

`AuthProvider`: `getSession` + `onAuthStateChange`; expose `{ session, isPending }`.  
Person profile: `profiles.kind === 'person'`.

Env: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (never service role). See `apps/mobile/.env.example`.

---

## 10. Suggested build phases

Ship in vertical slices that stay demoable with the live kiosk.

### Phase 0 — Foundation

- Rename app to Home Hub; wire icon/splash from logo.
- Theme tokens + fonts + base UI primitives.
- Auth gate + member link.
- Query client + query-keys + Realtime helper.
- Tab shell with tint wash.

### Phase 1 — Daily drivers

- Lists (full CRUD/check/share).
- Tasks + bounty claim/complete.
- Rewards wallet + redeem + parent approve.

### Phase 2 — Workout

- Read coach plan + cardio complete + quick log + swap.
- Exercise progress fields + merge RPC if needed.
- Port camera stack → verified strength → 20★.
- Coach cron awareness of mobile strength (server follow-up).

### Phase 3 — Home life

- Calendar views + event create/edit.
- Meals board + Recipes browse/import.
- Today dashboard polish.

### Phase 4 — House media & polish

- Jukebox remote (with clear offline/agent messaging).
- Profiles / blob avatars.
- Settings parity.
- iPad layouts, a11y, empty states, offline toasts.

---

## 11. Existing mobile scaffold

Already in monorepo:

- `apps/mobile` — Expo Router stub (`index` login, `home`), SDK ~58, `@hub/shared`, AsyncStorage Supabase client.
- `apps/mobile/AGENTS.md` — Expo versioning rules: **fetch current Expo docs**; use `npx expo install`.

Extend this package; do not create a second Expo app.

Note: GainGang is on a different Expo major. Port **patterns and native capability list**, then resolve packages to whatever SDK `apps/mobile/package.json` currently uses via Expo docs + `expo install`.

---

## 12. Acceptance criteria (definition of done)

An agent may treat the mobile app as “v1 complete” when:

1. A person can sign in, link to their `members` row, and see plaster/paper UI with Newsreader/Manrope and member colors.
2. Lists, tasks, and rewards work on device and update the kiosk over Realtime (and vice versa).
3. Today’s coach plan appears; cardio can be completed for 15★; strength can be completed manually for 20★.
4. Supported strength moves can be verified with the front camera on a **dev-client** build; progress appears on the kiosk; full clear awards 20★ once.
5. App icon is the house + three family dots on plaster; no GainGang colors or fonts remain in UI.
6. iPhone and iPad both usable (tablet not a stretched phone only).
7. No service-role keys in the client; parent actions gated appropriately.

---

## 13. Prompt block (paste to start an implementation agent)

```text
You are building the Home Hub Expo app in home-hub/apps/mobile.

Read and follow:
- docs/MOBILE_APP.md (this brief)
- docs/DESIGN_SYSTEM.md + apps/kiosk/src/styles/tokens.css (brand)
- docs/MOBILE_WORKOUT.md + docs/WORKOUT_COACH.md (workout)
- docs/TASKS.md (tasks)
- packages/shared (types + createHubClient)
- Kiosk screens under apps/kiosk/src/screens/* for behavior parity
- GainGang repo ONLY for Expo Router / auth / React Query / Vision Camera rep-counting architecture — never its visual theme

Goals:
1. Plaster & Paper branding; Home Hub logo as icon (house + moss/clay/honey dots).
2. Full useful kiosk parity on iPhone/iPad (see MOBILE_APP.md feature map); skip idle/sleep/SoftKeyboard.
3. Verified strength workouts writing into home-hub Supabase (coach_plans progress + complete_plan_part).
4. Architecture like GainGang (router, auth gate, hooks, camera pipeline).

Start with Phase 0 + Phase 1 unless told otherwise. Use npx expo install. Keep commits/scope focused. Prefer @hub/shared types. Stars only via existing RPCs.
```

---

## 14. Key reference paths

```
home-hub/
  docs/MOBILE_APP.md          ← this brief
  docs/DESIGN_SYSTEM.md
  docs/MOBILE_WORKOUT.md
  docs/WORKOUT_COACH.md
  docs/TASKS.md
  docs/JUKEBOX.md
  assets/home-hub-logo.png
  apps/mobile/                ← implement here
  apps/kiosk/src/screens/     ← behavior reference
  apps/kiosk/src/data/        ← hooks / live / mappers
  packages/shared/src/        ← types, colors, supabase factory

GainGang/                     ← architecture reference only
  app/_layout.tsx, app/index.tsx, app/(tabs)/, app/rep-counter.tsx
  context/auth-context.tsx, context/query-client.tsx
  lib/rep-counting/*, lib/query-keys.ts, lib/supabase.ts
  components/rep-counter/*
```
