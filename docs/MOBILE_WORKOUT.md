# Mobile workout (future) — notes from GainGang sync design

Reference for building workouts + verification into the **home-hub mobile app**. A GainGang ↔ hub webhook/CLI integration was prototyped and then reverted in favor of owning this in mobile. Keep the product decisions below; do not reintroduce a separate GainGang edge sync unless product goals change.

## Product decisions (locked)

- **Cardio** on the kiosk: AI coach plans from recent activity (Strava can still auto-complete cardio + 15★).
- **Strength / calisthenics** on the kiosk: should come from the household member’s daily plan when they train via home-hub (mobile), not from an external GainGang sync.
- **Unlinked / no mobile plan today:** AI coach still fills both cardio and strength.
- **Completion:** track **per-exercise progress**; award **20★** for strength only when all required moves for that day are met (same idea as `complete_plan_part('strength')`).
- Manual **“I did it”** on the kiosk remains a valid override.

## Current hub contracts (already live)

| Piece | Role |
| --- | --- |
| `coach_plans` | One row per `(member_id, date)`; `plan` jsonb = kiosk `CoachPlan` (`cardio` + `strength`) |
| `complete_plan_part(member, 'cardio'\|'strength', feel?)` | Inserts `activities` + **15/20★**; idempotent per part/day |
| `activities` | Log; `plan_part` marks star-earning completions; Realtime → kiosk |
| `integrations` | Pattern for linking external accounts (`provider`, `account_key`, `meta.member_id`) — used by Strava/Google today |
| Strava | Activities-only inbound webhook; does **not** write plans |

Canonical types: `packages/shared/src/types.ts` (`CoachPlan`, `CardioPlan`, `StrengthPlan`, `Exercise`).

Kiosk UI: `apps/kiosk/src/screens/workout/Workout.tsx` — cardio “I did it”; strength list + optional guided `Session.tsx`.

## Recommended mobile shape

Build verification and logging in **`apps/mobile`** (Expo), writing straight into home-hub Supabase under the household member — same tables the kiosk already reads.

```mermaid
sequenceDiagram
  participant Mobile
  participant Hub as home-hub Supabase
  participant Coach as coach edge
  participant Kiosk

  Note over Mobile,Coach: Morning or on open
  Coach->>Hub: cardio plan (and strength if no mobile plan)
  Mobile->>Hub: upsert today strength plan for member
  Hub-->>Kiosk: realtime coach_plans

  Note over Mobile,Kiosk: During workout
  Mobile->>Hub: per-exercise progress on plan.strength.exercises
  Mobile->>Hub: complete strength when all met (20 stars)
  Hub-->>Kiosk: realtime activities plus plan checks
```

### Plan write

- Mobile (or a small hub RPC) upserts **only** `plan.strength` for today when the user has a mobile workout scheduled.
- Prefer a merge helper so cardio is not wiped (the reverted design used `upsert_coach_plan_part(p_member, p_date, p_part, p_fragment, p_model)`).
- Tag authorship in `coach_plans.model` (e.g. `coach`, `mobile`, `coach+mobile`) so the morning `coach` cron can:
  - **Skip replacing strength** when a mobile strength block already exists.
  - Still fill **cardio** if missing.
  - Fill **both** when there is no mobile plan.

### Exercise progress fields (optional on `Exercise`)

Useful for kiosk checkmarks without a second table — re-add to `packages/shared` + `toCoachPlan` when mobile lands:

- `externalId` — stable id of the planned move
- `unit` — `reps` | `seconds` | `miles`
- `target` / `amount` / `done`

### Completion / stars

When every required strength exercise has `done === true` (or `amount >= target`):

- Insert `activities` with `kind: 'strength'`, `plan_part: 'strength'`, and award **20★** (mirror `complete_plan_part` / the reverted `apply_gaingang_exercise_progress` behavior).
- Idempotent: one strength part per member per day (`activities_one_part_per_day`).

### Verification

Camera / pose verification stays **inside the mobile app** (same product idea as GainGang’s rep counting). Hub only needs verified totals (or “exercise met” events) written to the plan/activity rows. No outbound webhook from GainGang.

## Coach cron behavior to implement later

Today’s coach (`supabase/functions/coach/index.ts`) upserts a full plan and skips members who already have any row for today. For mobile strength:

1. Treat “plan exists” as skip only when **both** real cardio and strength are present.
2. If strength is from mobile, regenerate **cardio (+ meta) only**.
3. Swap / “Try again” for those members: cardio only.

## What was prototyped then removed

Do **not** restore these unless you deliberately want GainGang as an external source again:

| Area | Removed pieces |
| --- | --- |
| home-hub package | `packages/gaingang` (login/sync CLI) |
| home-hub functions | `gaingang-sync`, `gaingang-webhook` |
| home-hub SQL | `upsert_coach_plan_part`, `apply_gaingang_exercise_progress`, `gaingang_links`, cron `gaingang-sync-daily` |
| home-hub coach | GainGang-aware merge in `coach/index.ts` |
| GainGang | `notify-home-hub` edge function + `activity_exercises` trigger `0081_notify_home_hub` |

Strava linking, heat-map icons, day detail dialog, and streak UI are **unrelated** and remain.

## Mapping cheat sheet (if you ever mirror a GG-style day plan)

| Source move | Hub `Exercise` |
| --- | --- |
| `unit: reps`, target N | `sets` ≈ rounds, `reps` ≈ ceil(N / rounds), `target: N` |
| `unit: seconds` (plank) | `sets: 1`, `seconds: N` |
| Day title / category | `StrengthPlan.title` / `focus` |
| Why line | e.g. `From mobile · …` |

Filter equipment-gated moves the same way the athlete profile / preferences dictate.

## Ops checklist when building mobile

1. Auth: map mobile user → home-hub `members.id` (household).
2. Upsert today’s strength into `coach_plans` (merge, don’t clobber cardio).
3. Write per-exercise progress; Realtime already refreshes the kiosk.
4. On day clear → strength activity + 20★.
5. Adjust coach daily/skip/swap so mobile strength is preserved.
6. Optional Settings “Mobile workout linked” status (read-only), similar to Strava’s `strava_links` pattern.
