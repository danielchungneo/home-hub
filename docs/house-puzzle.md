# House Puzzle — Design Doc

The hub's **Games** section: a timed escape-room hunt around the house. The kiosk is the scoreboard; every puzzle runs on the players' phones. The full product spec lives in `artifacts/bone-heist-handoff/` (SPEC.md, RATIONALE.md, prototype).

---

## 1. Core loop

- **Start:** Kiosk → More → Games → pick a hunt → *Open the lobby*. The lobby shows a QR to `https://chung-smart-home.vercel.app/api/hunt/join?s=<joinToken>`. Each phone picks a name and color. No app install.
- **Play:** *Begin the hunt* starts the server clock. All phones share one step and one phase. Riddle steps end with an NFC tap; puzzle steps are solved on any phone. The kiosk shows the trail, the current step, the shared hint ladder and a case log.
- **Finish:** Moose's 5-digit code is on the buried bone. Players type it on the kiosk keypad; the clock stops at the moment it was typed (even if the hub was offline). Then they name their team for the leaderboard and the engraved coaster.
- Hints add **+1:00** each (confirmed before applying, counted in `hints_used` and elapsed time). There is no skip.

### Surfaces

| Surface | Role |
|---|---|
| **Kiosk** `apps/kiosk/src/screens/games/` | Start, leaderboard, lobby + QR, active scoreboard, hints, pause/end, code keypad, team name + coaster. Preview: `/dev/hunt?state=…` |
| **Phone** `smart-home/…/spotify-nfc/src/hunt/` | Join, waiting, intro, every step and puzzle, NFC check-in screens, kiosk handoff, done |
| **Phone API** `smart-home/…/spotify-nfc/api/hunt/*.js` | Plain Vercel functions that call security-definer RPCs with the publishable key |

---

## 2. Data + security

Migration: `supabase/migrations/20261210044112_bone_heist.sql` (replaces the old `house_puzzle` schema, seeds hunt #1 and a "Holiday Hunt" draft). Narrative: Moose's Lost Bone.

| Table | What |
|---|---|
| `hunts` | Hunt cards (`slug`, `no`, `status`, `content` JSON for intro/blurbs/coaster caption) |
| `hunt_steps` | 7 steps: clue text, hint ladders per phase, kiosk beat, puzzle `config` |
| `hunt_tags` | NFC tags: random id, label, step + phase, 4 backup letters (one decoy) |
| `hunt_secrets` | `final_code` per hunt. No client grants; only `hunt_submit_code` reads it |
| `hunt_sessions` | Live run: `status` lobby/running/paused/finished, `step`, `phase`, `hint_level`, `hints_used`, timer fields, `join_token` |
| `hunt_session_players` | Phones (name, color, private `device_token`) |
| `hunt_checkins`, `hunt_events` | Tag taps and the case log |
| `leaderboard_entries`, `coaster_claims` | Finished teams and coaster orders |

- **Kiosk** (signed-in household): reads tables through RLS and calls `hunt_create_lobby`, `hunt_begin`, `hunt_pause`, `hunt_resume`, `hunt_end`, `hunt_next_hint`, `hunt_submit_code`, `hunt_save_result`.
- **Phones** (anon): only the RPCs `hunt_phone_state`, `hunt_join`, `hunt_checkin`, `hunt_puzzle_solved`, `hunt_phone_hint`, called through `/api/hunt/*`. A phone proves itself with the `device_token` returned by `hunt_join`. Device tokens and `final_code` never appear in any payload.
- **Realtime:** a trigger broadcasts `changed` on the public topic `hunt:<sessionId>` whenever the session moves. Kiosk and phones refetch on it; phones also poll every 6 s and replay queued actions after going offline.
- **Clock:** clients sync to the server's clock (round-trip midpoint) so every screen shows the same time.

---

## 3. Hunt #1 — "Moose's Lost Bone" (slug: `bone-heist`)

Moose lost his prized bone; players retrace his steps across seven stops. About 35 minutes.

| # | Step | Type | Phases | Tag |
|---|---|---|---|---|
| 1 | Where dinner waits | `riddle` | — | Food bowl |
| 2 | One man’s trash | `riddle` | — | Trash can |
| 3 | Dig through the trash | `slide` (cross board, cartoon trash dig, precomputed walkthrough) | — | — |
| 4 | Put the torn photo back together | `jigsaw` (music-room photo) | `jig` | — |
| 5 | Spell it on the piano | `piano` (room cards → suit lock → mic) | `find` → `lock` → `play` | Piano (find) |
| 6 | Ask Moose | `collar` | — | Moose's collar |
| 7 | Facial recognition → dig map | `treasure` | `a` → `b` → `dug` | none (selfie unlocks dig) |

The Bathroom decoy tag belongs to no step; tapping it shows "Not this one".

NFC tags hold `https://chung-smart-home.vercel.app/api/hunt/tag?t=<id>`. A phone without NFC types the 4 letters printed on the tag. Tag ids and letters are in the migration seed.

---

## 4. Local / deploy

### home-hub

```bash
pnpm db:push          # applies the bone_heist migration
pnpm db:types
pnpm dev:kiosk        # Games is under More
```

Optional `VITE_HUNT_URL` in `apps/kiosk/.env` (defaults to `https://chung-smart-home.vercel.app`).

### smart-home phone app

```bash
cd "smart-home/Chung Smart Home/spotify-nfc"
cp .env.example .env   # VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY (home-hub project)
npm install
npm run dev:api        # vercel dev on :3001 (/api/hunt/*)
npm run dev            # http://localhost:3000/hunt/ (proxies /api)
npm test
npm run build          # static files in hunt/
```

Deploy from `Chung Smart Home` with `npm run deploy:prod`. Set the same two Supabase env vars in Vercel.

---

## 5. Open decisions

- [ ] Real riddle text, room photos and the piano word (currently stand-ins, marked "TBD" on the phone)
- [ ] Coaster prize: who engraves and how claims are delivered
- [ ] Physical puzzle box / bone with the code
- [ ] Printing and placing the NFC tags
