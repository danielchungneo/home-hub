# The Great Bone Heist: implementation spec (for Dev)

- **Status:** approved by Daniel (Dec 7, 2026). He asked for this to go to Dev as PRs in both repos: "Also tell remind him that this is a react solution so feel free to use libraries to make the UI puzzles better and cleaner."
- **Source of truth:** the HTML prototype in this folder. There is no Figma file for this hunt (Daniel: "Let's skip the figma for now").
  - \`index.html\` (loads \`styles.css\`, \`fonts.css\`, \`js/data.js\`, \`js/kiosk.js\`, \`js/phone.js\`, \`js/app.js\`). \`house-hunt-prototype.html\` is the same thing as one file.
  - Screenshots: \`shots/\`. Files starting with \`k\` are kiosk screens at 1920×1080; files starting with \`p\` are phone screens at 390×844.
  - Any screen can be opened directly with a hash: \`index.html#s=<stateId>&view=kiosk|phone|both&chrome=0\`. The state ids are the screenshot names without the number prefix and without \`.png\`, for example \`k-code-offline\` for \`k23-code-offline.png\` and \`p-s2-show\` for \`p16-s2-show.png\`.
  - Design notes: \`RATIONALE.md\`. Older background: home-hub \`docs/house-puzzle.md\`. **That doc is out of date** (6 steps, chords, lockbox, digit reveals). Where they disagree, this spec and the prototype win.
- **Brand:** Plaster & Paper (home-hub) only. **Don't use the Moreland brand** (Geist, crimson accent).

---

## 1. Overview and the 7-step flow

Moose the dog stole the Golden Bone. One team of detectives follows seven steps around the house on their phones. The kiosk is the scoreboard: it shows the timer, the progress trail, the final code keypad, and the leaderboard.

| # | Step | Where it happens | What finishes it |
|---|---|---|---|
| 1 | Riddle: "Where dinner waits" | Phone shows the riddle. Physical NFC tag **under Moose's food bowl**. | A phone checks in at the food-bowl tag. |
| 2 | **Sliding block puzzle** (Layton style). A scroll takes the place of the key. | Phone | The scroll slides out through the gap at the bottom middle. The scroll then unrolls and shows riddle 3. |
| 3 | Riddle: "Up where the work gets done" | Phone. NFC tag on the **panda picture in Daniel's office, 2nd floor**. | The panda-picture tag. |
| 4 | **Jigsaw** (4×3 = 12 pieces) of the room photo, then **spot the difference** (the piano is missing from Moose's copy) | Phone | The jigsaw is complete **and** the piano is found in the difference. |
| 5 | Riddle: "Find what vanished" → NFC tag on the **piano** → the phone opens the **mic page**: spell a word by playing piano notes (A–G) in order | Piano tag, then phone mic (or the on-screen keys) | The piano tag checks in (phase: find), then the whole word is played (phase: play). |
| 6 | Riddle: "Catch Moose" | NFC tag on **Moose's collar** | The collar tag. |
| 7 | Two riddles: 7a → **back door** tag → 7b → left side of the backyard → **dig up a bone that has a 5-digit code** | Phone (riddles, back-door tag), backyard, then **kiosk keypad** | The kiosk accepts the 5-digit code. **That stops the timer.** |

After the finish: the kiosk takes the **team name once** (up to 20 characters). That name goes on both the per-hunt leaderboard and the coaster claim.

Rules that apply everywhere:
- **No skipping, ever.** There is no skip control anywhere. A step is finished only by doing it (or by following the "Show me how" hint and then doing it).
- **Hints are free.** They add no time penalty and are unlimited. The success screen counts them only as "N hints · hints are free".
- **Timing is server-authoritative** (see §2.3).
- **One leaderboard per hunt.** More hunts will come, so every hunt-scoped table is keyed by \`hunt_id\`.

---

## 2. Repo split

Both repos are React. home-hub \`apps/kiosk\` is React 18 + Vite + TS with CSS Modules and custom properties (no Tailwind, MUI or CSS-in-JS, because of Pi performance). Chung-Smart-Home \`spotify-nfc/\` is plain Vercel Node functions. Its \`spotify-nfc/recipe/index.html\` is a React + Vite build inlined into one HTML file.

### 2.1 danielchungneo/home-hub: kiosk (\`apps/kiosk\`)
A RAM-limited Pi 3 B+ (1 GB) at 1920×1080. The kiosk is a **scoreboard only**. It has no puzzles, no mic and no images beyond the Moose art and the coaster SVG.

Kiosk screens (§4.1):
- Hunt picker / start
- Lobby with the join QR
- Active hunt (timer, 7-step trail, "Right now" panel, hint card, case log)
- Step-done beat overlay
- Code keypad and its states
- Success
- Team name (claim)
- Rank + engraving check
- Coasters being made
- Per-hunt leaderboard

The kiosk **writes**:
- Create the lobby session.
- Begin.
- Pause / resume.
- End hunt.
- The next hint.
- Code submissions (server-side check).
- The team name and coaster claim.

The kiosk **reads** the session, the steps' progress and the leaderboard, live.

Suggested entry point: a **Games** area. The prototype's start header reads "Games · House hunts", and the empty state says "Add one in Settings → Games". The sidebar has no Games tab today, so Dev should pick the least invasive entry (a new rail item, or Settings → Games) and flag it in the PR.

### 2.2 danielchungneo/chung-smart-home: phone web app + API + NFC (\`spotify-nfc/\`)
The phone app runs the hunt:
- Join
- Story intro
- All 7 step screens
- Puzzles: slide, jigsaw, spot the difference, piano
- Hint ladder
- Check-in results
- "Head to the kiosk"
- Done/rank

**NFC follows the Spotify pattern.** The tag holds a plain URL that hits an API route, and the route returns a page. Proposed routes, all under \`spotify-nfc/api/\`:

| Route | Purpose |
|---|---|
| \`/api/hunt/join?s=<sessionToken>\` | The URL in the kiosk's lobby QR. Serves the phone app, or redirects into it, on the join screen. |
| \`/api/hunt/tag?t=<tagId>\` | **The URL written on every NFC tag.** Resolves the tag, records the check-in against the phone's session, and serves the phone app showing the check-in result (loading → success beat or one of the error states in §4.2). |
| \`/api/hunt/letters\` (POST) | Backup: check in with the **4 letters printed on the tag** (p11 sheet). Same server logic as the tag route. |
| \`/api/hunt/puzzle\` (POST) | Phone reports that a phone-side puzzle is solved (slide, jigsaw+diff, piano word). The server validates the transition (right step, right phase) before advancing. |
| \`/api/hunt/hint\` (POST) | The next rung of the current step/phase's hint ladder. |

- Don't break \`/api/play\`. Keep \`spotify-nfc/api/*.js\` as plain Vercel Node functions. Use underscore-prefixed helper files (\`_supabase.js\`) so they aren't exposed as routes.
- The phone UI can be a new React + Vite app in Chung-Smart-Home (for example \`spotify-nfc/hunt/\`), built and deployed like the recipe page. Dev chooses the build layout.
- Supabase keys: the phone uses only the anon/public key plus a per-phone session token. **Service-role keys stay server-side in Vercel env vars.**

### 2.3 How the kiosk and phones talk (server-authoritative timing)
- **Both clients read one \`hunt_sessions\` row** from the shared Supabase project, which is already home-hub's backend, over **Supabase Realtime** (\`postgres_changes\` on the session row, players, step progress and hint level). There's no direct kiosk↔phone channel.
- **All state changes go through server functions** (Postgres RPC / security-definer functions, or the Vercel API routes that call them). Clients never write timestamps.
- **Timer:**
  - Elapsed time = \`now_server − started_at − paused_total\`, with \`stopped_at\` as the end.
  - Clients get the server time offset once, using a lightweight \`select now()\` RPC, and re-sync on reconnect.
  - The display ticks locally with \`requestAnimationFrame\` or a 500 ms interval, updating only the text node. This is cheap on the Pi.
  - Reloading either device never resets the timer.
- **Stop time = the moment the kiosk presses Enter** on a 5-digit code that the server accepts.
  - If the kiosk is offline at Enter, the kiosk stores \`entered_at_client\` adjusted by its last known server offset. When it reconnects, the server checks the code. **If the code is right, \`stopped_at = entered_at\`.** If it's wrong, the timer keeps running and the wrong-code message shows.
  - The server should reject an \`entered_at\` later than its receive time or earlier than \`started_at\`.
- **Offline queues:**
  - Phones keep puzzle and hint actions locally and replay them when they're back online. Check-ins are idempotent per (session, tag).
  - The kiosk shows the offline pill but keeps showing the locally computed timer.

---

## 3. Data model (Supabase, shared)

Based on \`RATIONALE.md\` "Data model notes for Dev", expanded. Everything hunt-scoped carries \`hunt_id\`.

\`\`\`
hunts(
  id uuid pk, slug text unique,          -- 'bone-heist'
  no int,                                 -- "Hunt #1"
  title text, blurb text,
  status text check (draft|ready|archived),
  final_code text,                        -- SERVER ONLY. Never selected by any client policy/view.
  content jsonb,                          -- config-driven placeholders (§12): intro note, coaster caption, …
  created_at timestamptz)

hunt_steps(
  hunt_id fk, n int,                      -- 1..7, pk (hunt_id, n)
  type text check (riddle|slide|jigsaw|piano|collar|treasure),
  short text, kind text, title text,      -- kiosk trail label / kicker / "Right now" title
  clue text, clue_b text,                 -- clue_b = riddle 2 of 2 (step 7)
  hints jsonb,                            -- ordered; last item = the "Show me how" text
  diff_hints jsonb, play_hints jsonb, hints_b jsonb,   -- phase ladders (step 4 diff, step 5 play, step 7b)
  beat text,                              -- Moose's confession after the step
  config jsonb)                           -- puzzle definition: slide layout+exit, jigsaw photo, diff pair+target box,
                                          -- piano word, list options. No secrets.

hunt_tags(
  id text pk,                             -- random, unguessable (e.g. 10+ chars); this is what the tag URL carries
  hunt_id fk, step_n int, phase text,     -- e.g. step 5 'find', step 7 'a'
  label text,                             -- "Food bowl", "Panda picture", "Piano", "Moose's collar", "Back door", "bathroom"
  letters4 char(4) unique)                -- printed on the tag; the no-NFC backup

hunt_sessions(
  id uuid pk, hunt_id fk, join_token text unique,
  status text check (lobby|running|paused|finished|ended),
  started_at timestamptz, stopped_at timestamptz,
  paused_at timestamptz, paused_total interval default 0,
  step int, phase text,                   -- current step + phase (jig|diff, find|play, a|b)
  hint_level int default 0,               -- shared ladder position for the current step/phase
  hints_used int default 0,
  code_entered_offline_at timestamptz,    -- pending offline code check
  created_at timestamptz)

hunt_session_players(
  id uuid pk, session_id fk, name varchar(20), color text,   -- member palette key
  device_token text unique, joined_at timestamptz)

hunt_events(                              -- case log + audit (feed on kiosk)
  id bigserial pk, session_id fk, step_n int,
  kind text,                              -- checkin|puzzle_solved|hint|code_wrong|code_ok|pause|…
  text text, player_id fk null, at timestamptz default now())

leaderboard_entries(
  id uuid pk, hunt_id fk, session_id fk unique,   -- one entry per finished session
  team_name varchar(20) not null,
  seconds int not null,                           -- from server started/stopped
  finished_at timestamptz)

coaster_claims(
  id uuid pk, entry_id fk, team_name varchar(20),
  count int check (1..8),
  status text check (queued|engraved|cancelled),
  created_at timestamptz)
\`\`\`

**Security rules**
- \`hunts.final_code\` must never reach a phone or the kiosk:
  - Revoke column \`select\` for \`anon\`/\`authenticated\`, or keep it in a separate \`hunt_secrets\` table with no client policy.
  - The kiosk sends the entered digits to an RPC such as \`hunt_submit_code(session_id, code, entered_at)\`, which returns \`{ok, stopped_at}\`.
- Step content (clues, hints, puzzle config) can be public to session members. The "Show me how" text is only included in the response once the ladder reaches that tier, if we want to avoid it being read early from the network tab. That's optional.
- **Tags are generic and reusable:** the server decides whether a tag answers the session's *current* step/phase. That yields ok / wrong / early / dupe.
- **Ranking** is per \`hunt_id\`, sorted by \`seconds asc\`. Ties: earlier \`finished_at\` first.
- A new hunt is **new rows only**. No code change.

---

## 4. Screens and states

### 4.1 Kiosk (home-hub): 1920×1080
| Screen / state | Shot | What it shows / behavior |
|---|---|---|
| Loading | \`shots/k01-loading.png\` | Skeleton header and two panels that fade in. sr-only "Loading the hunt". |
| Error | \`shots/k02-error.png\` | Moose art, "Couldn't load the hunt", "The hub can't reach the hunt server right now. Nothing is lost.", mono detail line, **Reload** (88 px). |
| Empty: no hunts | \`shots/k03-nohunt.png\` | Dashed empty slot: "No hunts set up yet" / "Add one in Settings → Games. Moose is ready when you are." |
| Start + hunt picker | \`shots/k04-start.png\` | Header "Games / House hunts" and a **Leaderboards** button. Left: hunt cards. A ready hunt shows "Record: 28:32 · Bone Squad". A draft hunt shows "· coming soon" and is disabled (\`aria-disabled\`). Right: hero with the selected hunt's title and blurb, **Start the hunt** (gold, xl), **See the leaderboard**. |
| Leaderboard top 10 | \`shots/k05-lb.png\` | "← Back", "Leaderboard / Fastest detectives", hunt switcher (segmented). Table: Rank · Team · Time · Date. #1 gets a trophy icon. |
| Leaderboard loading | \`shots/k06-lb-loading.png\` | 6 skeleton rows. |
| Leaderboard error | \`shots/k07-lb-error.png\` | "Couldn't load the leaderboard" / "The hub can't reach the server. Times are safe; this is just the display." **Try again**. |
| Leaderboard empty | \`shots/k08-lb-empty.png\` | Draft hunt selected: "No times yet" / "Be the first detectives on the board. The first finish sets the record." |
| Leaderboard: 20-char name | \`shots/k30-lb-long.png\` | "Grandma's Bone Squad" on one line. |
| Leaderboard: your row | \`shots/k33-lb-mine.png\` | The team's row is highlighted with a "You" pill. If the team is outside the top 10, add a "…" row and then the team's row with its rank. |
| Lobby, nobody joined | \`shots/k09-lobby-empty.png\` | QR "Scan to join" / "Point your phone camera here. No app needed." Detectives: "Waiting for detectives…" and a dashed "Nobody's joined yet. Scan the code with a phone to join. / Each phone that joins shows up here." **Begin the hunt** disabled and "At least one phone needs to join first." **Cancel**. |
| Lobby, 3 joined | \`shots/k10-lobby.png\` | "3 detectives ready" with player chips (avatar + name, member color). **Begin the hunt** enabled. |
| Active, step 1 | \`shots/k11-active-1.png\` | Header: Moose, "Hunt #1", title, "Live · 3 phones" pill, avatars. Left: big timer, "Step 1 of 7 · Riddle → tag", "Moose's trail" with 7 markers (Done ✓ / Now / Locked). Right: "Right now" title + blurb, "The clue is on your phones", **Stuck? Show a hint**, **Enter Moose's code** (locked look), **Case log** ("Nothing yet. Moose is feeling confident."). Footer: **Pause**, **End hunt**, "Timer runs from the server clock, so it survives a reload." |
| Active, step 4 | \`shots/k12-active-4.png\` | Trail: 1–3 Done, 4 Now. Case log lists the latest 3 events with time stamps. |
| Step-done beat overlay | \`shots/k13-beat.png\` | Dialog: "Step 2 of 7 done", "Moose's confession", quoted beat, **Keep going**, "Closes by itself in 8 seconds". Auto-dismisses after 8 s. |
| Hint on kiosk | \`shots/k14-hint.png\` | Sticky "Hint" card in "Right now". Button becomes **Another hint**. |
| Kiosk "Show me how" | \`shots/k15-hint-show.png\` | Sticky "Show me how" card with the explicit answer. The button stays **Show me how** and keeps working (unlimited). |
| Hub offline | \`shots/k16-offline.png\` | Alert pill: "Hub offline. Phones keep playing and the timer keeps counting. Reconnecting…" **Try now**. The timer keeps ticking. |
| Paused | \`shots/k17-paused.png\` | The timer label reads "Paused". Footer button reads **Resume**. Paused time is excluded on the server. |
| End hunt confirm | \`shots/k18-end.png\` | Dialog: "End the hunt?" / "Everyone's phones will show "Hunt ended." This run won't go on the leaderboard." **End hunt** (alert), **Keep playing**. Phones then show the expired state (p05). |
| Keypad tapped before step 7 | \`shots/k19-code-early.png\` | Dialog: "Keypad locked" / "Nice try. The keypad opens at step 7." / "Moose's code is written on his buried treasure. Follow the trail to step 7 first. You're on step N." **Back to the hunt**. |
| Step 7, keypad unlocked | \`shots/k20-active-7.png\` | "Enter Moose's code" is gold with a key icon. |
| Code keypad | \`shots/k21-code.png\` | Header pill "Timer running · mm:ss". Left: Moose, "Step 7 · the last one", "Enter the code from the bone", "Five digits, written on Moose's buried treasure. The right code stops the clock.", "← Back to the hunt". Right: 5 digit boxes and a message ("Tap the digits. 2 to go." / "Press Enter to check it."), a 3×4 keypad (1–9, Clear, 0, ⌫) with 200×104 px keys, and **Enter** (gold, disabled until 5 digits). A physical keyboard's number keys also work. |
| Wrong code | \`shots/k22-code-wrong.png\` | Boxes turn error-colored and shake (transform only; no shake with reduced motion). "That's not Moose's code. Check the bone and try again." The next digit press clears the boxes. **Unlimited tries.** |
| Code entered while offline | \`shots/k23-code-offline.png\` | The hub-offline pill. Keypad message: "The hub is offline. Your time stopped when you pressed Enter. We'll check the code the moment it reconnects." Digits are locked until the check. On reconnect: correct → success with the fixed time; wrong → wrong-code state, timer continues. |
| Success | \`shots/k24-success.png\` | CSS burst (transform/opacity), Moose, "Code accepted · clock stopped", "Case closed!", final time at hero size, "3 hints · hints are free · Moose has been read his rights.", **Put your team on the board**. |
| Team name (claim) | \`shots/k25-claim.png\` | "Final time" pill. "Leaderboard + coasters" / "Name your detective team." / "You type it once. It goes on the leaderboard and gets engraved on the back of your wood coasters. Up to 20 letters." Name field (placeholder "Team name, like Bone Squad") with an N/20 counter, a coaster preview on the right ("Tap the name to type it."), "Coasters to engrave" stepper (1–8, default = number of players; "One per detective. Same team name on each."), **See our rank**, **Don't save our time**. |
| Typing | \`shots/k26-claim-typing.png\` | The on-screen keyboard opens (the Pi has no keyboard). It has a coaster live preview on top ("Live preview / Back of the coaster / N of 20 letters"), ⇧ Aa, - & space, ⌫, **Done**. |
| Empty name error | \`shots/k27-claim-empty.png\` | Inline error: "Add a team name. It goes on the leaderboard and on your coasters." |
| At 20-character limit | \`shots/k28-claim-long.png\` | Status: "That's the 20-character limit, so the name fits on the leaderboard." Letter keys become \`aria-disabled\`. |
| Rank + engraving check | \`shots/k31-rank.png\` | "#1 The Great Bone Heist · leaderboard", "You're #3 of 12." (or "New record! You're #1."), compact table with your row. Right: "Check the engraving", coaster preview, "3 coasters · once the laser starts, there's no undo. / Moose has been told the same about the couch.", **Save and engrave**, **Edit name**. |
| Rank, 20-char name | \`shots/k29-rank-long.png\` | As above with "Grandma's Bone Squad". |
| Coasters being made | \`shots/k32-made.png\` | "Your coasters are being made." / "Noah's Crew is #3 on the board. The laser is warming up for 3 coasters. Moose is serving his sentence: one (1) real bone, eaten slowly." Up to 5 coaster thumbnails. **Done**, **See the leaderboard**. |

### 4.2 Phone (chung-smart-home): 390×844 reference
The top bar on every in-hunt screen shows a 7-segment progress bar and the timer.

| Screen / state | Shot | What it shows / behavior |
|---|---|---|
| Join loading | \`shots/p01-join-loading.png\` | Spinner, "Joining the hunt…", "Checking the code from the hub." |
| Join form | \`shots/p02-join.png\` | Moose, hunt title, "Join the investigation", "Your name" input (max 20, counter "4/20", helper "So your team knows who found what."), "Your color" swatches (radiogroup, 8 member colors), **Join**. |
| Join empty name | \`shots/p03-join-empty.png\` | "Add a name so your team knows who found what." (alert, \`aria-invalid\`). |
| No hunt running | \`shots/p04-not-started.png\` | "No hunt running yet" / "Moose hasn't stolen anything today. Tap "Start the hunt" on the hub, then scan the new code." **Try again**. |
| Link expired | \`shots/p05-expired.png\` | "This hunt link expired" / "That hunt already ended, or a new one started. Scan the code on the hub to join the current hunt." **I scanned a new code**. Also shown after "End hunt". |
| Waiting for hub | \`shots/p06-waiting.png\` | "You're in, Noah." / "Waiting for someone to tap "Begin the hunt" on the hub." "Detectives here" list. Advances automatically on Begin. |
| Story intro | \`shots/p07-intro.png\` | "Case file #1", title, "A note from Moose" bubble, "How it works" 3-point list, **Read the first clue**. |
| Step 1 riddle | \`shots/p08-s1.png\` | Kicker "Step 1 of 7 · Riddle → tag", title, Moose bubble with the riddle and a "Riddle TBD" placeholder tag, NFC card "Found it? Tap the tag." + "Hold the top of your phone on the tag. On iPhone, tap the banner that pops up.", link "Can't scan? Type the 4 letters on the tag", footer **Hint**. |
| Step 1 hints 1–2 | \`shots/p09-s1-hints.png\` | Sticky hint cards "Hint 1", "Hint 2". The button reads **Another hint** / **Show me how**. |
| Step 1 Show me how | \`shots/p10-s1-show.png\` | Only the final card: "Show me how / Look under Moose's food bowl and tap the tag on the bottom." |
| Letters-on-tag sheet | \`shots/p11-code.png\` | Bottom sheet "Type the letters on the tag" / "Every tag has 4 letters printed on it, like MNKJ. They're only for checking in. They're not Moose's 5-digit code." 4-letter input, **Check in**. |
| Step 1 done | \`shots/p12-s1-done.png\` | "Got it! Food bowl", "Step 1 of 7 done", "Moose's confession" beat, "Next clue · step 2 / Puzzle unlocked: Moose's crate. Slide the scroll out to get the next clue.", "Saved on every phone and on the hub.", **Open the crate puzzle**. |
| Step 2 slide | \`shots/p13-s2.png\` | Puzzle clue, move counter "0000", help "Drag a block, or focus it and use arrow keys.", 5×6 tray with the exit gap at the bottom middle, footer **Hint** + **Restart**. |
| Step 2 hint tier 1 | \`shots/p14-s2-t1.png\` | Text hint 1. |
| Step 2 hint tier 3 | \`shots/p15-s2-t3.png\` | Outlined block plus an arrow: "Move the outlined block down." Card "Hint 3". |
| Step 2 Show me how | \`shots/p16-s2-show.png\` | "Show me how · move 1 of 22: slide the scroll down." Footer: **← Back**, **Next move →**, restart icon. |
| Step 2 done | \`shots/p17-s2-done.png\` | "Solved!", "Step 2 of 7 done", the scroll unrolls ("The scroll says" + riddle 3), **Got it, go**. |
| Step 3 riddle | \`shots/p18-s3.png\` | As step 1, panda picture. |
| Step 4 jigsaw empty | \`shots/p19-s4.png\` | Clue, "0 of 12 placed", "Stand-in photo" tag, 4×3 board, loose-piece tray, **Peek**, **Hint**. |
| Jigsaw part + wrong drop | \`shots/p20-s4-part.png\` | "6 of 12 placed", "Not quite. That piece belongs somewhere else." |
| Jigsaw peek | \`shots/p21-s4-peek.png\` | Faint photo under the board; toggle reads **Hide photo**. |
| Jigsaw Show me how | \`shots/p22-s4-show.png\` | "Moose put the next piece in for you. The glowing spot shows where the next one goes." |
| Spot the difference | \`shots/p23-s4-diff.png\` | "Spot what's missing", "Your rebuilt photo is on top. Moose's copy is below. Tap the thing that's different.", "Your photo" / "Moose's copy", **Pick from list**, **Hint**. |
| Diff wrong tap + hint | \`shots/p24-s4-miss.png\` | Soft ✕ where tapped, "Nope, that's the same in both. Keep looking." After 2 wrong taps, hint 1 appears. |
| Diff pick-from-list | \`shots/p25-s4-list.png\` | Options Window / Lamp / Plant / Piano / Panda picture / Rug. A wrong pick: "The lamp is in both photos. Try again." |
| Diff Show me how | \`shots/p26-s4-diff-show.png\` | Dashed circle around the piano in **both** photos plus the card "The circled spot is where the piano is…" |
| Diff found | \`shots/p27-s4-found.png\` | Solid ring on the piano, "The piano is missing from Moose's copy!", **Next clue**. |
| Step 4 done | \`shots/p28-s4-done.png\` | "Solved!", banner "The piano is missing from Moose's copy.", confession, "Next clue · step 5" with the find-the-piano riddle, **Got it, go**. |
| Step 5 find piano | \`shots/p29-s5-find.png\` | "Find what vanished" riddle + NFC card. |
| Piano ready | \`shots/p30-s5-ready.png\` | "Spell it on the piano", Moose bubble with a "Word TBD: BADGE" tag, 5 empty letter slots, "Your phone listens to the piano for each note. Nothing is recorded or sent anywhere.", **Start listening**, **Play on screen**, **Hint**. |
| Mic permission | \`shots/p31-s5-ask.png\` | The OS/browser prompt (mock in the prototype). |
| Listening | \`shots/p32-s5-listen.png\` | Level meter, slots "B A _ _ _", "Listening for letter 3… play one note and let it ring.", **Stop listening**. |
| Wrong note | \`shots/p33-s5-wrong.png\` | "Heard F. Not that one, but your letters are safe. Letter 3 is still waiting." **Progress kept.** |
| Mic denied | \`shots/p34-s5-denied.png\` | Alert "The microphone is off for this page." "To turn it on": iPhone and Android instructions, **Try the mic again**, **Play on screen**. |
| On-screen keys | \`shots/p35-s5-keys.png\` | One octave of white keys C D E F G A B with black keys as decoration. "Tap the keys. Play along on the real piano if you like." Slots "B A D". **Use the mic instead**. |
| Piano Show me how | \`shots/p36-s5-show.png\` | "Show me how / The word is BADGE / Play these notes in order: B → A → D → G → E", played notes ticked, next note outlined, and the next on-screen key lit. |
| Step 6 collar | \`shots/p37-s6.png\` | "Catch Moose" riddle + NFC card. |
| Step 7 riddle 1 | \`shots/p38-s7a.png\` | "Riddle 1 of 2" + NFC card (back door). |
| Back door found | \`shots/p39-s7-tag.png\` | "Got it! Back door", "One more riddle…", Moose bubble, "Riddle 2 of 2" card, **Go dig**. *Prototype glitch:* the riddle-2 card shows "undefined" in the screenshot. It should show step 7's \`clue_b\`. |
| Step 7 riddle 2 | \`shots/p40-s7b.png\` | "Riddle 2 of 2: dig it up", shovel card "The treasure is a bone with a 5-digit code on it. No tag here: bring the code to the hub.", **We dug up the bone!**, **Hint**. |
| Riddle 2 Show me how | \`shots/p41-s7b-show.png\` | "Dig in the backyard on the left side of the house, three big steps from the fence." |
| Head to the kiosk | \`shots/p42-kiosk.png\` | Bone graphic "• • • • •", "Step 7 of 7 · last stop", "Head to the kiosk and enter the code from the bone.", "The clock is still running. It stops when the hub accepts Moose's 5-digit code.", Moose bubble, footer card "Enter the code on the hub's keypad". |
| Clock stopped | \`shots/p43-stopped.png\` | "Clock stopped", final time, "Case closed!", "Name your team on the hub to get on the leaderboard and claim your coasters.", "Go to the hub to name your team". |
| Done / rank | \`shots/p44-done.png\` | "Noah's Crew is #3!", "Case closed in 32:24. Your coaster is being made:", coaster preview, "Moose is serving his sentence: one (1) real bone." |
| Check-in loading | \`shots/p45-checkin-loading.png\` | Spinner, "Checking in…", "Asking the hunt if this is the right spot." |
| Wrong tag | \`shots/p46-checkin-wrong.png\` | "Not this one" / "That's the bathroom tag. Moose has never been in there willingly. Re-read the clue and keep sniffing." **Back to the clue**. |
| Out-of-order tag | \`shots/p47-checkin-early.png\` | "Too early!" / "You found the Moose's collar tag, but that's for a later step. Remember it and come back. Right now: step 3." |
| Already found | \`shots/p48-checkin-dupe.png\` | "Already found" / "Shelby checked in here 2 minutes ago. Your team's on step 3." **See the current clue**. |
| Network failure | \`shots/p49-checkin-net.png\` | "Couldn't check in" / "Your phone couldn't reach the hunt, so this tap didn't count yet. Check your Wi-Fi, then try again or tap the tag again." **Try again**, **Back to the clue**. |
| Not joined | \`shots/p50-checkin-nojoin.png\` | "You found a hunt tag!" / "This phone isn't in a hunt yet. Scan the code on the hub to join, then tap the tag again." |
| Offline banner | \`shots/p51-offline.png\` | Banner above the step: "You're offline. Keep solving; we'll send it when you're back." Puzzles stay playable. |

**Not drawn in the prototype (Dev to add, styled like p05):** a phone "Hunt ended" screen after the kiosk ends a hunt, using the copy in the end-confirm dialog. And an in-flight "Checking…" state on the kiosk Enter button if the server takes over 300 ms.

---

## 5. Hint ladder

- **One hint button** sits in the footer of every phone step and phase. The kiosk has the same ladder on its "Stuck? Show a hint" button. **Both advance one shared \`hint_level\`** on the session, so a hint asked on the kiosk shows on the phones and the other way round.
- **Button label:** 0 shown → **"Hint"**, then **"Another hint"**, and once the next press reaches the final tier → **"Show me how"**. After the final tier, the label stays "Show me how". Presses are **unlimited**, and each extra press repeats or extends the final tier, as listed below.
- **No time cost. No skipping.** Hints never advance the step. The step only completes when it is actually done.
- **\`hints_used\`** counts every hint press (plus jigsaw Peek, which the prototype counts as a hint) and is shown on the success screen.

| Step / phase | Press 1 ("Hint") | Press 2 ("Another hint") | Press 3 | Final "Show me how" (and later presses) |
|---|---|---|---|---|
| 1 Food bowl riddle | "It's in the kitchen, down near the floor." | "It's where my dinner waits, and you have to turn it over." | none (3-rung) | "Look under Moose's food bowl and tap the tag on the bottom." Earlier hint cards are hidden. |
| 2 Sliding puzzle (4 rungs) | Text: "The scroll only fits through the gap in the middle of the bottom edge. Clear that middle column first." | Outlines the block to move: "Move the outlined block next." | Outline **plus arrow**: "Move the outlined block down." | Walks the shortest solution **from the current position** one move at a time: "Show me how · move k of N: slide the <piece> <direction>." Controls **← Back** / **Next move →**. See §6.1. |
| 3 Panda riddle | "It's on the second floor." | "It's a room with a desk, and a black-and-white picture on the wall." | none | "Go up to Daniel's office and tap the tag on the panda picture." |
| 4 Jigsaw (3 rungs) | "Corners first: the window is top right." | Outlines the next loose piece in the tray and its slot: "The glowing piece in the tray goes in the glowing spot on the board." | none | Places that piece: "Moose put the next piece in for you. The glowing spot shows where the next one goes." **Each further press places one more piece.** |
| 4 Spot the difference (3 rungs) | "Look along the left wall of both photos." | "Compare the bottom-left corner of each photo: one has a big black instrument." | none | Dashed circle around the piano in both photos: "The circled spot is where the piano is. It is in your photo, but missing from Moose's copy. Tap inside the circle." The player still taps it. |
| 5 Find the piano | "It's in the room from the photo." | "It's the thing that went missing from Moose's copy." | none | "Go to the piano and tap the tag on its side." |
| 5 Piano play (3 rungs) | "It's 5 letters, and only uses A to G." | "Police officers wear one. Starts with B." | none | "The word is BADGE. Play these notes in order: B → A → D → G → E". Played notes are ticked and the next is outlined. The next key is lit on the on-screen keyboard: "Next note: X. No piano? Tap "Play on screen"." |
| 6 Collar riddle | "Moose was last seen near something soft." | "He wears his secret, and he can never take it off." | none | "Find Moose and tap the tag on his collar." |
| 7a Back door riddle | "The riddle is about a door I use to get outside." | "I scratch it every morning when I want to go out." | none | "Go to the back door and tap the tag on it." |
| 7b Dig riddle | "Out the back door, turn toward where the sun sets." | "It's the left side of the house, in the backyard, near the fence." | none | "Dig in the backyard on the left side of the house, three big steps from the fence." |

The hint level resets to 0 when the step or phase changes. All hint texts are config in \`hunt_steps\` (§12). The ladder length is implied by how many hints are stored, with the last one being "Show me how" (the slide puzzle adds its board tiers).

**Kiosk hint card text** (\`kHintText\`): the same text as the phones for text ladders. For puzzle finals it explains what the phones are showing:
- Slide: "The phones are walking you through the solution, one move at a time. Next: slide the <piece> <direction>."
- Jigsaw: "The phones show where the next piece goes, and Moose puts one piece in for you each time you ask."
- Diff: "The phones circle the spot where the piano is missing. Tap inside the circle."
- Piano: "The word is BADGE. Play B, A, D, G, E on the piano, in that order."

---

## 6. Puzzle mechanics

### 6.1 Sliding block puzzle (step 2)
- **Board:** 5 columns × 6 rows. The exit gap is under **column 3** (index 2) on the bottom edge. Reference implementation: \`js/app.js\` ("Sliding block puzzle"), layout in \`js/data.js\` \`SLIDE0\`.
- **Pieces** (\`SHAPES\`):
  - gold **scroll** 2×2 (starts at top center, x=2,y=0)
  - 2 × red 2×2
  - green L (Lr, Ll)
  - grey tall stone 1×2 (g2v ×2)
  - grey wide stone 2×1 (g2h)
  - grey small stone 1×1 (g1 ×3)
- **Win:** the scroll sits directly above the exit (x = 2, y = 4). The scroll then animates out and the done screen unrolls it.
- **Verified** with \`tools/gen_layton.mjs\` (BFS): the minimum is **22 single-cell moves** (19 piece moves), from 2,934 reachable states.
- **One solution of 22 moves, from the start:**
  1. Scroll down
  2. Wide stone right
  3. Small stone down
  4. Small stone down
  5. Small stone left
  6. Big red block left
  7. Big red block down
  8. Tall stone down
  9. Tall stone down
  10. Wide stone right
  11. Green L block up
  12. Green L block up
  13. Wide stone right
  14. Small stone left
  15. Scroll down
  16. Green L block right
  17. Green L block up
  18. Small stone up
  19. Small stone up
  20. Big red block left
  21. Scroll down
  22. Scroll down

  (Identical pieces are interchangeable.)
- **Input:**
  - Pointer drag: the piece moves cell by cell and stops at blockers. A fast drag can cross several cells in the same direction.
  - Keyboard: focus a piece and use the arrow keys.
  - Every piece is a \`<button>\` with an aria-label like "Scroll, row 1, column 3".
- **Move counter:** 4 digits, "0000". It's display only, with no effect on time or rank.
- **Restart** returns to \`SLIDE0\`.
- **Solver:** run BFS on the client from the current position for hint tiers 2–3 (the next move) and for the Show-me-how walkthrough.
  - State key = sorted positions per piece type, so identical pieces don't multiply states.
  - Under 3k states, so it's instant on a phone. Run it only when a hint is requested.
- **Show-me-how walkthrough:**
  - Compute the solution from the current board.
  - **Next move →** plays the shown move (counts toward the move counter). **← Back** undoes it.
  - If the player moves a piece themselves and it matches the shown move, the walkthrough advances.
  - Otherwise, recompute from where they are. The "move k of N" count restarts.
  - The last move is playable. A past prototype bug blocked it; the fix is in the current prototype.
- **Shared state:** the puzzle runs on each phone separately. The solve is reported once to the server (§2.2), and teammates' phones then move to the step-2 done screen.

### 6.2 Jigsaw (step 4, first phase)
- **12 pieces, 4 columns × 3 rows**, square-cut (no tabs in the prototype; tabs are fine if a library makes them look good). The photo is \`config.jigsaw.photoUrl\` (placeholder "Stand-in photo").
- The tray order is fixed and shuffled: \`[7,2,10,0,5,11,3,8,1,9,4,6]\`. The counter reads "N of 12 placed".
- **Pieces snap only into their correct slot.** A wrong drop or tap returns the piece to the tray with "Not quite. That piece belongs somewhere else." There's no penalty.
- **Two input paths:** drag a piece onto the board, or tap a piece (selected) then tap a slot. Tapping a slot with nothing selected shows "Pick a piece from the tray first."
- **Peek** lays the photo faintly under the board (toggle "Peek" / "Hide photo"). The prototype counts it as a hint in \`hints_used\`.
- When all 12 are placed: "Photo rebuilt!", then after about 900 ms (200 ms with reduced motion) the screen switches to spot the difference.
- **Hints:** see §5.

### 6.3 Spot the difference (step 4, second phase)
- Two photos stacked: "Your photo" (the room **with** the piano) and "Moose's copy" (**without** the piano). Same framing, about 4:3. The difference target is a box in photo coordinates, \`PIANO_BOX = {x:18, y:96, w:126, h:124}\` in a 400×300 image. Store it as percentages in config.
- A tap **inside the box in either photo** = found: ring, "The piano is missing from Moose's copy!", **Next clue**, and the case log entry "Spotted it: the piano is missing".
- A wrong tap puts a soft ✕ where it was tapped: "Nope, that's the same in both. Keep looking." **After 2 wrong taps, hint 1 appears automatically.** No penalty.
- **Pick from list** is the non-visual / motor fallback: Window, Lamp, Plant, Piano, Panda picture, Rug. A wrong pick: "The <item> is in both photos. Try again."

### 6.4 Piano mic step (step 5)
- **Phase find:** the riddle plus the piano tag check-in. The check-in switches this phone (and teammates, via the session) to **phase play**.
- **Word:** \`config.piano.word\`, letters **A–G only**, placeholder **BADGE**. Slots = word length.
- **Mic path:**
  - Requires HTTPS and a user tap.
  - "Start listening" triggers the browser permission prompt.
  - Listening shows a level meter.
  - Pitch detection runs **on the device**. "Nothing is recorded or sent anywhere."
- **Note acceptance:**
  - Map the detected frequency to the nearest pitch class and **ignore the octave**.
  - Accept a note only if it's stable for about 150–250 ms and above a loudness floor.
  - Then wait for a release or a new onset before accepting the next note, so one held note isn't counted twice. Repeated letters must be playable as separate strikes.
  - Tune thresholds on the real piano.
- **Tolerance rule: a wrong note never erases progress.**
  - Mic: "Heard F. Not that one, but your letters are safe. Letter 3 is still waiting."
  - On-screen keys: "F isn't it. Your letters are safe."
- **Too quiet:** "Too quiet. Play a bit louder, or hold the phone near the piano."
- **Mic denied:** explanation plus iPhone/Android re-enable steps, **Try the mic again**, and **Play on screen**.
- **On-screen keyboard** (fallback, also one tap away from the mic path): white keys C D E F G A B. Tapping counts as playing that note. The black keys are decoration only.
- **Completion:** the last letter fills the slot, "You spelled it!", and after about 600 ms the step-done screen shows.

### 6.5 5-digit code keypad (kiosk, step 7)
- **Locked before step 7.** Pressing "Enter Moose's code" before the session is on step 7 opens the "Keypad locked" dialog (k19). The server also rejects code submissions before step 7.
- **Keys:** 0–9, Clear, ⌫ (delete), and **Enter** (enabled at 5 digits). The keys are 200×104 px.
- **Unlimited tries.** There's no lockout and no time penalty. A wrong code shakes the boxes (transform only) and shows "That's not Moose's code. Check the bone and try again." The next digit clears the boxes.
- **The correct code:**
  - The server sets \`stopped_at\` (server time at Enter), \`status = finished\`, and \`solved = 7\`.
  - The kiosk shows success (k24).
  - The phones show "Clock stopped" (p43).
- **Offline at Enter:**
  - The kiosk fixes the stop time locally at the Enter moment (\`code_entered_offline_at\`) and shows the offline message (k23).
  - On reconnect the server checks the code. If it's right, \`stopped_at\` = that fixed time. If it's wrong, the timer continues.
- **Step 7a/7b:** after the back-door tag, phones show riddle 2. **"We dug up the bone!"** sends phones to "Head to the kiosk" (p42) and adds the case log entry "Treasure dug up! Bring the code to the hub". The timer keeps running until the code is accepted. The keypad itself is unlocked from the start of step 7, because the lock is "step ≥ 7".

### 6.6 NFC check-in logic (server)
Given (session, tag):
1. **No session / phone not joined** → p50.
2. **Session not running** (lobby, ended) → p04 / p05.
3. **Tag belongs to the current step/phase** → record the check-in (idempotent), advance, and return the beat + next clue.
4. **Tag belongs to a later step** → "Too early!" (p47).
5. **Tag already checked in by a teammate / for a past step** → "Already found" (p48).
6. **Tag belongs to this hunt but not to the trail, or to another hunt** → "Not this one" (p46), naming the tag's label.
7. **Network error** → p49, with retry.

The letters backup uses the same logic, keyed by \`letters4\`.

---

## 7. Name entry

- **Phone join name** (detective name): up to 20 characters, required. It's only for "so your team knows who found what". Shown as avatar chips on the lobby and header. Colors come from the member palette.
- **Team name (kiosk, after the finish): entered once, up to 20 characters, used for both the leaderboard and the coaster.**
  - Input uses the kiosk \`SoftKeyboard\`: letters, shift, space, \`-\`, \`&\`, ⌫. No leading or double spaces. The first letter is auto-shifted.
  - The counter reads "N/20".
  - At 20 characters the letter keys are \`aria-disabled\` and the limit message shows: "That's the 20-character limit, so the name fits on the leaderboard."
  - The reason for the limit is leaderboard fit only. Daniel engraves the coasters himself.
- **Empty:** "Add a team name. It goes on the leaderboard and on your coasters."
- **Flow:** name → **See our rank** → rank + "Check the engraving" (coaster preview + count) → **Save and engrave** (writes \`leaderboard_entries\` + \`coaster_claims\`) or **Edit name**.
- **"Don't save our time":** leaves without a leaderboard entry. The prototype just goes back to start. Dev: confirm that the finished session isn't recorded.
- **Coaster preview:** round wood coaster with a paw, the name in Newsreader, and "BONE HEIST · mm:ss". The font shrinks with length: ≤10 → 34, 11–12 → 26, 13–16 → 21, 17–20 → 17 (at a 200 viewBox). See \`coasterSvg\` in \`js/kiosk.js\`.
- **Coaster count:** stepper 1–8, default = number of joined players.
- A 20-character example that must fit on one line everywhere: **"Grandma's Bone Squad"** (k28, k29, k30).

---

## 8. Copy strings

Use these exactly, curly quotes and apostrophes included. Strings marked *(placeholder)* are config (§12).

### Kiosk
| Key | Copy |
|---|---|
| header | "Hunt #N" · "<hunt title>" · "Live · N phones" · "Timer running · mm:ss" · "Final time mm:ss" |
| offline pill | "Hub offline. Phones keep playing and the timer keeps counting. Reconnecting…" · "Try now" |
| loading | "Loading the hunt" |
| error | "Couldn't load the hunt" / "The hub can't reach the hunt server right now. Nothing is lost." / mono "fetch /hunt/session failed · 503" / "Reload" |
| no hunts | "No hunts set up yet" / "Add one in Settings → Games. Moose is ready when you are." |
| start | "Games" / "House hunts" / "Leaderboards" · "Hunt #N" · "· coming soon" · "Record: mm:ss · <team>" / "Record: none yet" · blurb *(placeholder)*: "Moose stole the Golden Bone. He's a good boy but a terrible criminal, so he left a trail of clues. Seven steps, one buried treasure, about 35 minutes." · "Start the hunt" · "See the leaderboard" |
| leaderboard | "← Back" / "Leaderboard" / "Fastest detectives" · "Top 10 · each hunt has its own board" · columns "Rank" "Team" "Time" "Date" · "You" · "No times yet" / "Be the first detectives on the board. The first finish sets the record." · "Couldn’t load the leaderboard" / "The hub can’t reach the server. Times are safe; this is just the display." / "Try again" |
| lobby | "Step 1" / "Scan to join" / "Point your phone camera here. No app needed." · "Detectives" / "Waiting for detectives…" / "N detective(s) ready" · "Nobody's joined yet. Scan the code with a phone to join." / "Each phone that joins shows up here." · "Begin the hunt" · "Cancel" · "At least one phone needs to join first." |
| active | "Time" / "Paused" · "Step N of 7 · <kind>" · "Moose's trail" · marker states "Done" / "Now" / "Locked" · "Right now" · "The clue is on your phones" · "Stuck? Show a hint" / "Another hint" / "Show me how" · "Enter Moose's code" · "Case log" / "Nothing yet. Moose is feeling confident." · "Pause" / "Resume" · "End hunt" · "Timer runs from the server clock, so it survives a reload." |
| right-now blurbs | riddle: "Read the riddle on your phones, find the spot, then tap the tag." · slide: "Slide the blocks on any phone until the scroll drops out." · jigsaw: "Rebuild the photo on a phone, then spot what’s missing." · piano find: "Find what vanished from the photo and tap its tag." · piano play: "Spell the word by playing notes on the real piano." · collar: "Find Moose and tap the tag on his collar." · treasure: "Two riddles, one shovel. Then bring the code from the bone back here." |
| case log entries | "Food bowl found" · "Scroll freed from the crate" · "Panda picture found" · "Photo rebuilt, piano spotted" · "Piano found · time to play" · "Spelled it on the piano" · "Moose caught!" · "Back door found · riddle 2 of 2" · "Treasure dug up! Bring the code to the hub" · "Moose’s code accepted · clock stopped" |
| beat overlay | "Step N of 7 done" / "Moose’s confession" / "“<beat>”" / "Keep going" / "Closes by itself in 8 seconds" |
| end confirm | "End the hunt?" / "Everyone’s phones will show “Hunt ended.” This run won’t go on the leaderboard." / "End hunt" / "Keep playing" |
| keypad locked | "Keypad locked" / "Nice try. The keypad opens at step 7." / "Moose’s code is written on his buried treasure. Follow the trail to step 7 first. You’re on step N." / "Back to the hunt" |
| keypad | "Step 7 · the last one" / "Enter the code from the bone" / "Five digits, written on Moose’s buried treasure. The right code stops the clock." / "← Back to the hunt" · "Tap the digits. N to go." / "Press Enter to check it." · "Clear" · "Enter" · wrong: "That’s not Moose’s code. Check the bone and try again." · offline: "The hub is offline. Your time stopped when you pressed Enter. We’ll check the code the moment it reconnects." |
| success | "Code accepted · clock stopped" / "Case closed!" / mm:ss / "N hint(s) · hints are free · Moose has been read his rights." / "Put your team on the board" |
| claim | "Leaderboard + coasters" / "Name your detective team." / "You type it once. It goes on the leaderboard and gets engraved on the back of your wood coasters. Up to 20 letters." · placeholder "Team name, like Bone Squad" · "N/20" · empty error "Add a team name. It goes on the leaderboard and on your coasters." · limit "That’s the 20-character limit, so the name fits on the leaderboard." · "Coasters to engrave" / "One per detective. Same team name on each." · "See our rank" · "Don’t save our time" · aside "Tap the name to type it." · keyboard preview "Live preview" / "Back of the coaster" / "N of 20 letters" · "⇧ Aa" "space" "Done" |
| rank | "#N <hunt> · leaderboard" / "You’re #R of T." or "New record! You’re #1." · "Check the engraving" / "N coaster(s) · once the laser starts, there’s no undo." / "Moose has been told the same about the couch." · "Save and engrave" · "Edit name" |
| made | "Your coaster is being made." / "Your coasters are being made." · "<team> is #R on the board. The laser is warming up for N coaster(s). Moose is serving his sentence: one (1) real bone, eaten slowly." · "Done" · "See the leaderboard" |

### Phone
| Key | Copy |
|---|---|
| join | "Joining the hunt…" / "Checking the code from the hub." · title / "Join the investigation" · "Your name" · helper "So your team knows who found what. N/20" · error "Add a name so your team knows who found what." · "Your color" · "Join" |
| join errors | "No hunt running yet" / "Moose hasn’t stolen anything today. Tap “Start the hunt” on the hub, then scan the new code." / "Try again" · "This hunt link expired" / "That hunt already ended, or a new one started. Scan the code on the hub to join the current hunt." / "I scanned a new code" |
| waiting | "You’re in, <name>." / "Waiting for someone to tap “Begin the hunt” on the hub." / "Detectives here" |
| intro | "Case file #N" · "A note from Moose" · *(placeholder)* "I took the Golden Bone. I regret nothing. I left seven clues because I am a gentleman. Follow them all the way to my buried treasure, then bring my secret code back to the hub. The clock is ticking." · "How it works": "Read the clue here." / "Find the spot and tap its tag, or solve the puzzle." / "Seven steps. The last one ends at the hub." · "Read the first clue" |
| step header | "Step N of 7 · <kind>" · kinds: "Riddle → tag", "Sliding block puzzle", "Jigsaw → spot the difference", "Piano tag + mic", "Piano + mic", "Moving tag", "Double riddle → dig → code" |
| NFC card | "Found it? Tap the tag." / "Hold the top of your phone on the tag. On iPhone, tap the banner that pops up." · link "Can’t scan? Type the 4 letters on the tag" |
| letters sheet | "Type the letters on the tag" / "Every tag has 4 letters printed on it, like MNKJ. They’re only for checking in. They’re not Moose’s 5-digit code." · "Check in" |
| hint button | "Hint" / "Another hint" / "Show me how" · card labels "Hint", "Hint 1", "Hint 2", "Hint 3", "Show me how" |
| step done | "Got it! <tag>" or "Solved!" / "Step N of 7 done" · "Moose’s confession" · "Next clue · step N" / "The scroll says" · "Puzzle unlocked: Moose’s crate. Slide the scroll out to get the next clue." · "Saved on every phone and on the hub." · buttons "Open the crate puzzle" / "Open the photo puzzle" / "Got it, go" |
| slide | "Drag a block, or focus it and use arrow keys." · "The scroll is out!" · "Move the outlined block next." · "Move the outlined block <dir>." · "Show me how · move k of N: slide the <piece> <dir>." · "← Back" "Next move →" "Restart" |
| jigsaw | "N of 12 placed" · "Drag a piece onto the board, or tap a piece then tap a spot." · "Now tap where piece N goes." · "Pick a piece from the tray first." · "Not quite. That piece belongs somewhere else." · "Photo rebuilt!" · "All pieces placed." · "Peek" / "Hide photo" · hints §5 |
| diff | "Spot what’s missing" · "Your rebuilt photo is on top. Moose’s copy is below. Tap the thing that’s different." · "Your photo" · "Moose’s copy" · "Nope, that’s the same in both. Keep looking." · "The <item> is in both photos. Try again." · "The piano is missing from Moose’s copy!" · "Pick from list" / "Hide list" · "Next clue" · hints §5 |
| piano | "Find what vanished" · "Spell it on the piano" · clue *(placeholder)* "Every detective wears one on their chest. Spell it with piano notes: each key’s letter is a letter of the word." · "Your phone listens to the piano for each note. Nothing is recorded or sent anywhere." · "Start listening" · "Stop listening" · "Play on screen" · "Use the mic instead" · "Listening for letter N… play one note and let it ring." · "Heard X. Not that one, but your letters are safe. Letter N is still waiting." · "X isn’t it. Your letters are safe." · "Too quiet. Play a bit louder, or hold the phone near the piano." · "You spelled it!" · "Tap the keys. Play along on the real piano if you like." · denied: "The microphone is off for this page." / "To turn it on" / "iPhone: tap aA in the address bar → Website Settings → Microphone → Allow." / "Android: tap the lock icon → Permissions → Microphone." / "Try the mic again" · show: "The word is <WORD>" / "Play these notes in order:" / "Next note: X. No piano? Tap “Play on screen”." |
| step 7 | "Riddle 1 of 2" · "Got it! Back door" / "One more riddle…" / *(placeholder)* "You found my door. I scratch it every morning. Here’s where I dug." / "Riddle 2 of 2" / "Go dig" · "Riddle 2 of 2: dig it up" · "The treasure is a bone with a 5-digit code on it. No tag here: bring the code to the hub." · "We dug up the bone!" |
| kiosk handoff | "Step 7 of 7 · last stop" / "Head to the kiosk and enter the code from the bone." / "The clock is still running. It stops when the hub accepts Moose’s 5-digit code." / *(placeholder)* "Fine. You found my treasure. The code is on the bone. Please wash your hands. And the bone." / "Enter the code on the hub’s keypad" · stopped: "Clock stopped" / "Case closed!" / "Name your team on the hub to get on the leaderboard and claim your coasters." / "Go to the hub to name your team" |
| done | "<team> is #R!" / "Case closed in mm:ss. Your coaster is being made:" / "Moose is serving his sentence: one (1) real bone." |
| check-in | "Checking in…" / "Asking the hunt if this is the right spot." · "Not this one" / "That’s the <label> tag. Moose has never been in there willingly. Re-read the clue and keep sniffing." · "Too early!" / "You found the <label> tag, but that’s for a later step. Remember it and come back. Right now: step N." · "Already found" / "<name> checked in here N minutes ago. Your team’s on step N." · "Couldn’t check in" / "Your phone couldn’t reach the hunt, so this tap didn’t count yet. Check your Wi-Fi, then try again or tap the tag again." · "You found a hunt tag!" / "This phone isn’t in a hunt yet. Scan the code on the hub to join, then tap the tag again." · "Back to the clue" · "See the current clue" |
| offline banner | "You’re offline. Keep solving; we’ll send it when you’re back." |

### Step content (riddles, hints, beats): *(placeholders, config-driven)*
| Step | Clue | Hints (last = Show me how) | Beat |
|---|---|---|---|
| 1 Food bowl | "I eat here twice a day, but I never do the dishes. Flip over the place my dinner waits." | "It’s in the kitchen, down near the floor." / "It’s where my dinner waits, and you have to turn it over." / "Look under Moose’s food bowl and tap the tag on the bottom." | "Okay, yes, I was at my bowl. I also locked my next clue in a crate puzzle. Crime is hungry work." |
| 2 Crate | "My next clue is rolled up in a scroll at the top of my toy crate. Slide the blocks until the scroll can drop out of the gap at the bottom." | "The scroll only fits through the gap in the middle of the bottom edge. Clear that middle column first." / "The outlined block is the one to move next." / "The outline and arrow show the exact next move." | (kiosk) "Fine, you got my scroll. Read it carefully." |
| 3 Office | "Climb the stairs to the room where the work gets done. A black-and-white friend hangs on the wall, munching bamboo all day. Tap behind them." | "It’s on the second floor." / "It’s a room with a desk, and a black-and-white picture on the wall." / "Go up to Daniel’s office and tap the tag on the panda picture." | "The panda saw everything. Unfortunately, the panda is a picture." |
| 4 Photo | "I tore up a photo of this room. Put it back together, then compare it with my copy. Something’s missing." | jigsaw: "Corners first: the window is top right." / "Match the edges: look for the piece with the same colors as the spot next to one you’ve placed." · diff: "Look along the left wall of both photos." / "Compare the bottom-left corner of each photo: one has a big black instrument." | "The piano is gone from my copy! I definitely did not hide in it." |
| 5 Piano | find: "Something vanished from that photo. Go find the real one and tap its tag." · play: "Every detective wears one on their chest. Spell it with piano notes: each key’s letter is a letter of the word." | find: "It’s in the room from the photo." / "It’s the thing that went missing from Moose’s copy." / "Go to the piano and tap the tag on its side." · play: "It’s 5 letters, and only uses A to G." / "Police officers wear one. Starts with B." | "Bravo. That word is my favorite thing. It is not related to dogs. (It is.)" |
| 6 Moose | "I keep my last secret somewhere I can never lose it. Come find me, if you can." | "Moose was last seen near something soft." / "He wears his secret, and he can never take it off." / "Find Moose and tap the tag on his collar." | "You caught me. Fine. But my treasure is buried, and I only speak in riddles now." |
| 7 Treasure | 7a: "I go out to sniff the grass but I never use the handle. Find the door I scratch, and tap its tag." · 7b: "Out the door, then turn to the side where the sun goes down. Count three big steps from the fence, and dig where the dirt looks too fresh." | 7a: "The riddle is about a door I use to get outside." / "I scratch it every morning when I want to go out." / "Go to the back door and tap the tag on it." · 7b: "Out the back door, turn toward where the sun sets." / "It’s the left side of the house, in the backyard, near the fence." / "Dig in the backyard on the left side of the house, three big steps from the fence." | none |

---

## 9. Design tokens: Plaster & Paper

Source: home-hub \`apps/kiosk/src/styles/tokens.css\` and \`docs/DESIGN_SYSTEM.md\`, and the prototype \`styles.css\`. **Never write a hex value inside a component.** **Do not use the Moreland brand.**

| Token | Kiosk | Phone |
|---|---|---|
| \`--color-bg\` | **#E5E3DE** (plaster) | **#F0EBE3** (warm paper) |
| \`--color-surface\` | #F7F6F3 | #FFFDFA |
| \`--color-surface-sunken\` | #ECEAE5 | #E9E3D9 |
| \`--color-surface-muted\` | #F0EEEA | #F6F2EC |
| \`--color-ink\` | #25231F | #2E2A26 |
| \`--color-ink-2\` | #48443E | #4F4740 |
| \`--color-ink-3\` | #5C5750 | #615950 |
| \`--color-on-ink\` | #F7F6F3 | #FFFDFA |

Shared:
- \`--color-rail #D8D5CE\` · \`--color-highlight #F2F0EC\` · \`--color-border #E0DDD7\` · \`--color-border-strong #C4C0B8\` · \`--color-divider #E8E5DF\` · \`--color-track #CDC9C1\`
- \`--color-ink-soft #847E75\` (display ≥34 px only)
- Semantic: \`--color-alert #B4533A\` · success = moss · warning = clay · \`--color-star #F4D58D\` · \`--color-star-gold #E0B24F\` · \`--color-peach #E9A27E\`. Error text #8F3D28 on #F6E2DB.
- **Member palette** (deep + \`-tint\`, applied with \`data-color\`): moss #55623F, clay #7D513C, honey #735623, fjord #4B6270, plum #6E5A72, pine #3F5E4A, berry #7A4555, sand #8A6F4B, ocean #3E6B6A, rose #8B5E5E, slate #6B6560.
- **Hint button / gold:** gold \`--color-star-gold\`/\`--color-star\` with dark ink. Sticky-note hint cards use the sticky-note tokens.
- **Type:**
  - \`--font-display\` **Newsreader** 400 (titles, timer, big numbers).
  - \`--font-body\` **Manrope** 500/700/800.
  - \`--font-mono\` for error details only.
  - Display scale: sm 28 · md 34 · lg 44 · xl 64 · 2xl 72 · 3xl 120 · hero 200.
  - Text scale: xs 13 · sm 15 · md 17 · lg 20 · xl 22. Nothing below 13 px. Sentence case.
- **Spacing** (4 px): 4, 8, 12, 16, 20, 24, 32, 40, 48. Kiosk page padding: 32 top, 40 sides, 30 bottom.
- **Radii:** sm 12 · md 16 · lg 20 · xl 24 · 2xl 28 · 3xl 36 (dialogs) · pill 999 · paper 6.
- **Touch:** \`--touch-min\` **56 px** everywhere (kiosk and phone hunt pages), \`--touch-kid\` 64, \`--touch-big\` 88. Keypad keys are 200×104. Slide-puzzle cells are 54 px in the prototype, which is slightly under 56 on a 390 px-wide phone; keep the pieces easy to grab with the drag tolerance. On-screen piano keys are about 50 px wide on a 390 px phone; make them as tall as possible (≥64).
- **Motion:** \`--dur-fast 150 · base 300 · slow 450 · sheet 500\`, \`--ease-out cubic-bezier(.2,.8,.2,1)\`. **Transform and opacity only.** On the kiosk: no blur, no \`backdrop-filter\`, no big shadows, no canvas/WebGL. Respect \`prefers-reduced-motion\` (no shake, burst, unroll or slide animations).
- **Light mode only.**
- **Accessibility:**
  - Contrast ≥4.5:1 (≥3:1 for display ≥34 px).
  - 3 px fjord focus ring with 3 px offset.
  - Color is never the only signal: trail states also carry text (Done/Now/Locked).
  - Live regions for hints, check-in results, code messages and the case log.
  - Dialogs: \`role="dialog"\` + \`aria-modal\`, Escape closes, focus trapped and returned. The existing kiosk dialogs lack Escape/focus handling, so add it for the new hunt dialogs.
  - Every puzzle has a non-drag path: arrow keys (slide), tap-then-tap (jigsaw), pick-from-list (diff), on-screen keys (piano).

---

## 10. Components

From \`/workspace/design-notes/repo-ui-survey.md\`.

### home-hub kiosk: reuse
| Existing | Use for |
|---|---|
| \`Button\` (primary, secondary, surface, ghost, success; md 56 / lg 64 / xl 88), \`IconButton\` | All kiosk buttons: gold = primary with the star-gold token if a gold variant doesn't exist (add a \`gold\` variant). |
| \`Panel\`, \`Label\` (sentence-case labels) | Timer panel, "Right now", case log, lobby panels, leaderboard panel |
| \`Segmented\` | Hunt switcher on the leaderboard |
| \`Avatar\` / \`MemberBlobAvatar\`, \`Chip\`, \`StatusPill\` | Player avatars and chips, "Live · N phones", offline pill, "You" pill |
| \`QrCode.tsx\`, \`lib/qr.ts\` | Lobby join QR (encodes \`/api/hunt/join?s=<token>\`) |
| \`SoftKeyboard\` | Team-name entry |
| \`ScreenLoading\`, \`ErrorScreen\` | Kiosk loading and "Couldn't load the hunt" |
| Dialog/sheet patterns (PinDialog etc.) | Beat overlay, end confirm, keypad locked. Add Escape + focus trap. |
| \`Progress\` | Optional base for the 7-step trail; the trail itself is new |
| \`lib/supabase.ts\`, TanStack Query | Session reads + realtime subscription |
| \`NavContext\` + \`React.lazy\` | Register the hunt screens as lazy screens (RAM: don't load hunt code until opened) |

### home-hub kiosk: new
- \`HuntPicker\` (hunt cards with record / coming soon)
- \`HuntLobby\`
- \`HuntTimer\` (server-offset aware)
- \`StepTrail7\`
- \`RightNowPanel\` + \`HintNote\` (sticky)
- \`CaseLog\`
- \`BeatDialog\`
- \`CodeKeypad\` (5 boxes + 3×4 keys)
- \`HuntSuccess\` (CSS burst)
- \`TeamNameClaim\` + \`CoasterPreview\` (SVG)
- \`RankPanel\`
- \`LeaderboardTable\` (top 10 + "You" + "…" overflow row)

### Chung-Smart-Home phone: reuse
- The recipe page's warm phone tokens and fonts (same token names), and its phase-based state pattern (\`form | loading | success | error-*\`). Reuse its build approach if convenient (Vite → one inlined HTML).
- home-hub \`apps/list-shop\` phone patterns ("Link expired", banner error \`role="status"\`) as reference. Don't copy files across repos without need.

### Chung-Smart-Home phone: new
- \`PhoneTopBar\` (7 segments + timer)
- \`MooseBubble\`
- \`NfcCard\` + \`LettersSheet\`
- \`HintButton\` + \`HintCard\`
- \`StepDoneScreen\` (scroll unroll)
- \`CheckinResult\` (5 states)
- \`SlidePuzzle\`
- \`Jigsaw\`
- \`SpotDifference\`
- \`PianoSpell\` (mic + on-screen keys)
- \`KioskHandoff\`
- \`JoinForm\` (name + color swatches)
- \`OfflineBanner\`

### Library suggestions (Daniel: feel free to use libraries; the final choice is Dev's)
| Area | Options | Notes |
|---|---|---|
| Slide puzzle | **Hand-rolled pointer events** (the prototype is about 60 lines), or **@use-gesture/react** for drag. dnd-kit is built for sortable/droppable lists and fits poorly with grid-constrained sliding. Use **motion** (framer-motion) only if it helps the snap animation. | Keep it small. Put the BFS solver in a plain TS module, shared for hints and tests. |
| Jigsaw | **@dnd-kit/core** (pointer + touch + keyboard sensors) for tray → slot; or **headbreaker** (canvas jigsaw with tabs, heavier, canvas-based) | 12 pieces. Keep the tap-then-tap path whatever library is used. Snap only to the correct slot. |
| Spot the difference | Plain \`<img>\`/\`<svg>\` with pointer coordinates | No library needed. |
| Piano mic | **pitchy** (McLeod pitch method, small, monophonic: a good fit), or **pitchfinder**, or an AudioWorklet. **Meyda** is for chroma/chord features and is overkill for single notes. | On-device only, no recording upload. Needs HTTPS. |
| Animation | CSS transitions (kiosk), **motion** on the phone for the scroll unroll and piece snaps | Kiosk: transform/opacity only, light. |
| QR | Existing kiosk \`QrCode\` / \`lib/qr.ts\` (uqr) | Already in home-hub. |
| Celebration | CSS burst (as in the prototype). Avoid canvas-confetti on the Pi unless it's measured fine. | |
| State | Local \`useReducer\` per puzzle. Consider **XState** for the session/step flow only if it simplifies things. **TanStack Query** + Supabase Realtime for server state (already in kiosk). | |
| Realtime | **@supabase/supabase-js** (already in home-hub). Add it to Chung-Smart-Home phone app. | |

**Kiosk RAM:** lazy-load the hunt screens. No puzzle, audio or canvas libraries on the kiosk. Keep images small (SVG Moose and coaster). One realtime channel per session, unsubscribed on exit.

---

## 11. Acceptance checks

**Flow**
1. The kiosk start screen lists hunts. Drafts are visible but disabled ("coming soon"). The ready hunt shows its record.
2. "Start the hunt" opens the lobby with a QR. "Begin the hunt" is disabled until ≥1 phone joins. Joined phones appear live.
3. Scanning the QR opens the join form. A name and color are required, and the name is capped at 20. The phone waits, then shows the intro when Begin is pressed.
4. All 7 steps can be completed in order on a phone. The kiosk trail, "Right now" panel and case log update live on every device without a reload.

**No skip / hints**
5. **No skip control exists** on any kiosk or phone screen.
6. Every step and phase has the hint ladder. The button labels go Hint → Another hint → Show me how. Presses are unlimited. The timer is unaffected by hints. The success screen shows "N hints · hints are free".
7. A hint pressed on the kiosk appears on the phones and vice versa (shared \`hint_level\`).
8. The slide Show-me-how walks the solution from the current board. Next move plays the move (including the last one). Back undoes. A manual move that differs recomputes the solution.
9. The jigsaw Show-me-how places one piece per press. The diff Show-me-how circles the piano in both photos but still needs a tap.

**NFC / check-in**
10. Each tag URL (\`/api/hunt/tag?t=…\`) gives the right result: ok, wrong, early, already found, not joined. The letters backup gives the same results. Spotify \`/api/play\` still works.
11. Network failure during check-in shows p49 with retry, and the tap isn't lost.

**Puzzles**
12. Slide: the layout matches \`SLIDE0\`. It's solvable in 22 cell moves. Pieces can't overlap or leave the tray. Restart works. Keyboard arrows work.
13. Jigsaw: 12 pieces in 4×3. Wrong drops return to the tray with the message. Drag and tap-tap both work. Peek toggles. Completing it goes to the difference.
14. Diff: tapping the piano box in either photo counts. Wrong taps show ✕. After 2 wrong taps, hint 1 appears. The list fallback works.
15. Piano: the mic asks permission from a tap. The on-screen keys are always reachable. **A wrong note keeps progress.** Too quiet and mic-denied states match p33/p34. Completing the word finishes step 5. Audio never leaves the phone.

**Code and timing**
16. The keypad is locked before step 7 (k19), enforced in the UI and on the server.
17. Wrong codes: unlimited, shake, message, no penalty. The correct code stops the clock at the Enter moment (server time) and shows k24. Phones switch to p43.
18. Offline Enter: the stop time is fixed at Enter (k23). On reconnect, a correct code keeps that time and a wrong code lets the timer continue.
19. Reloading the kiosk or a phone mid-hunt keeps the same elapsed time (±1 s). Pause excludes paused time.
20. **The final code is never present in any response to a phone or the kiosk** (check the network tab and the Supabase anon queries).

**Finish, name, leaderboard**
21. The team name is entered once (≤20, "Grandma's Bone Squad" fits on one line in the field, the rank table and the leaderboard). The same name is stored on the leaderboard entry and the coaster claim.
22. Empty name is blocked with the error. The 20-character limit message shows and further letters are blocked.
23. The rank screen shows the correct rank ("You're #3 of 12." / "New record! You're #1."). Save and engrave creates one leaderboard entry per session and one coaster claim.
24. The leaderboard is per hunt, with a hunt switcher, top 10, your row highlighted, and the "…" overflow row when outside the top 10. Loading, error and empty states match k06–k08.
25. Ending a hunt: the confirm dialog, phones show the expired/ended state, and nothing is recorded.

**Quality**
26. Plaster & Paper tokens only, no raw hex in components, light mode only, no Moreland styling.
27. Touch targets ≥56 px (note the slide-cell/piano-key caveat in §9). Reduced motion turns off shake, burst, unroll and slide animations.
28. Kiosk performance: the hunt screens are lazy-loaded, there are no new heavy dependencies on the kiosk, and animations are transform/opacity only. Check memory on the Pi if possible.
29. Screenshots of each implemented screen, compared side by side with the matching \`shots/\` PNG, are attached to each PR.

---

## 12. Placeholder content and open questions

All placeholder content lives in **config/data** (\`hunts.content\`, \`hunt_steps\` columns/config, \`hunt_tags\`), not in component code. Swapping it in is a data change.

| Item | Placeholder in prototype | Where it lives |
|---|---|---|
| Riddle texts (steps 1, 3, 5 find, 6, 7a, 7b) | Drafts in §8, tagged "Riddle TBD" | \`hunt_steps.clue\`, \`clue_b\` |
| Hint texts | Drafts in §8 | \`hunt_steps.hints\`, \`diff_hints\`, \`play_hints\`, \`hints_b\` |
| Moose beats / intro note | Drafts in §8 | \`hunt_steps.beat\`, \`hunts.content.intro\` |
| **Piano word** (A–G letters only) | **BADGE** | \`hunt_steps.config.piano.word\`. Validate \`^[A-G]+$\` on write. |
| **Two room photos** (with piano / without piano, same framing, ~4:3) | SVG "Stand-in photo" | \`hunt_steps.config.jigsaw.photoUrl\`, \`config.diff.photoA\`, \`photoB\`, \`targetBox\` |
| **Final code** | **47372** | \`hunts.final_code\` (server-only) |
| **Sample leaderboard rows** | 11 seed rows (Bone Squad 28:32 … Snack Break) | Real \`leaderboard_entries\` only. Don't seed production; use seed data for local/dev only. |
| Tag letters | "MNKJ" example | \`hunt_tags.letters4\` |
| Second hunt | "The Holiday Hunt" (draft) | \`hunts\` row, status draft |

**Open questions for Daniel** (not blocking the build; keep these parts config/feature-flagged):
1. **Does the coaster prize stay?** If not, hide the coaster preview, the stepper and the claim. The name screen then only saves the leaderboard entry.
2. **Is the puzzle box dropped?** It isn't in the approved 7-step flow. The ending is the bone code on the kiosk.
3. **How should coaster claims reach Daniel?** Options: a kiosk list, a notification, or a Slack message. For now, store \`coaster_claims.status = queued\` so any of these can read it.
4. Also open from earlier: the real riddle texts, the piano word, and the two photos (see table above).

---

## 13. Suggested PR breakdown

**Shared / data first** (either repo, wherever Supabase migrations live; home-hub has \`supabase/migrations\`):
- **DB-1:** hunt tables (§3), RLS, the server-only \`final_code\`, RPCs:
  - \`hunt_create_lobby\`
  - \`hunt_join\`
  - \`hunt_begin\`
  - \`hunt_checkin(tag|letters)\`
  - \`hunt_puzzle_solved\`
  - \`hunt_next_hint\`
  - \`hunt_pause/resume\`
  - \`hunt_end\`
  - \`hunt_submit_code\`
  - \`hunt_save_result(team_name, coasters)\`
  - \`server_now\`
- Seed the Bone Heist rows with placeholder content.

**Chung-Smart-Home (phone + API)**
1. **CSH-1 API + NFC routes:** \`/api/hunt/join\`, \`/api/hunt/tag\`, letters backup, check-in result logic (§6.6). No change to \`/api/play\`.
2. **CSH-2 Phone shell:** join, waiting, intro, top bar/timer (server offset), realtime session subscription, offline banner, join/expired/not-started errors, design tokens.
3. **CSH-3 Riddle steps + check-in screens + hint ladder** (steps 1, 3, 5-find, 6, 7a/7b) and the step-done/reveal screens.
4. **CSH-4 Sliding block puzzle** + BFS solver + walkthrough hints (+ unit tests for the solver: 22 moves).
5. **CSH-5 Jigsaw + spot the difference** (+ list fallback, peek).
6. **CSH-6 Piano mic step** (pitch detection, on-screen keys, tolerance, denied/quiet states).
7. **CSH-7 Finish on phone:** head to the kiosk, clock stopped, done/rank.

**home-hub (kiosk)**
1. **HH-1 Hunt entry + start/picker + per-hunt leaderboard** (loading/error/empty, hunt switcher) + lobby with join QR.
2. **HH-2 Active hunt scoreboard:** server-timer hook, trail, right-now, shared hint ladder, case log, beat overlay, pause/resume, end confirm, offline pill.
3. **HH-3 Code keypad:** locked-before-7, unlimited tries, server check, offline-Enter fixed time, success.
4. **HH-4 Team name + coaster preview + rank + claims** (20-char limit, coaster count stepper, "Don't save our time").
5. **HH-5 Polish:** reduced motion, dialog focus/Escape, Pi performance pass, screenshot comparison against \`shots/\`.

Order: DB-1 → CSH-1/HH-1 in parallel → the rest. Each PR should include screenshots next to the matching \`shots/*.png\`.
