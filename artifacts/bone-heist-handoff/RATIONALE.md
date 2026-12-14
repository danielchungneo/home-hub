# The Great Bone Heist: design rationale (v3.1: no skipping, 20-character names)

Clickable prototype: `index.html` (or the single-file `house-hunt-prototype.html`). Screenshots are in `shots/`: `k*` are kiosk shots at 1920×1080, `p*` are phone shots at 390×844 @2x, and `00-overview` is the prototype shell.
This is design only. No repo was changed. Figma was skipped, as Daniel asked.

## Who does what
- **Kiosk (home-hub, RAM-limited 1920×1080 touch tablet):** the scoreboard. It shows the big timer, "Step n of 7" with a 7-marker trail, hints, a case log, the **final code keypad**, the per-hunt leaderboard and the team name entry. It animates only transform and opacity.
- **Phones (Chung-Smart-Home on Vercel):** run the hunt. Each NFC tag opens `/api/hunt/tag?t=<tagId>`, following the same pattern as `spotify-nfc/api/play.js`, which returns a `page()`. A check-in then shows Moose's story beat plus the next clue.
- **Sync:** both read one hunt-session row over Supabase Realtime. The timer is computed from the server's `started_at` / `stopped_at`, so reloading either device never resets it.

## Screens for each step
| # | Step | Phone | Kiosk |
|---|---|---|---|
| 1 | Riddle → **food bowl** (tag under the bowl) | p08 clue, p09 hints 1–2, p10 **Show me how**, p11 "letters on the tag" backup, p12 done | k11 step 1 |
| 2 | **Sliding block puzzle**: free the scroll | p13 tray, p14 hint tier 1, p15 tier 3 arrow, p16 **Show me how**: solution move by move, p17 scroll unrolls to show the next riddle | k13 beat overlay |
| 3 | Riddle → **office, panda picture** | p18 | trail |
| 4 | **Jigsaw (4×3) → spot the difference** | p19 empty, p20 part-placed with a wrong drop, p21 peek, p22 jigsaw **Show me how**, p23 diff, p24 wrong tap + hint, p25 pick-from-list, p26 diff **Show me how** (piano circled), p27 found, p28 done → piano | k12 step 4 |
| 5 | **Piano tag → note spelling** | p29 find-the-piano clue, p30 ready, p31 mic permission, p32 listening, p33 wrong note, p34 mic denied, p35 on-screen keys, p36 **Show me how** (notes + lit key) | k14 hint, k15 kiosk Show me how |
| 6 | Riddle → **Moose's collar tag** | p37 | |
| 7 | **Double riddle → backyard, left side → dig** | p38 riddle 1, p39 back-door tag shows riddle 2, p40 dig with "We dug up the bone!", p41 riddle 2 **Show me how**, p42 "Head to the kiosk", p43 clock stopped, p44 done | k19 keypad blocked before step 7, k20 keypad unlocked, k21 keypad, k22 wrong code, k23 offline, k24 success |
| End | Leaderboard + team name | p44 "You're #3" | k25–28 name entry (empty error, 20-character limit), k29 rank + coaster with a 20-character name, k30 leaderboard with a 20-character name, k31 rank, k32 being engraved, k33 board with your row highlighted |
| Start | Hunt picker + leaderboards | | k04 picker, k05 top 10, k06 loading, k07 error, k08 empty (draft hunt) |

Edge-state shots: kiosk loading, error, no hunts, empty lobby, offline, paused and end-confirm (k01–03, k09, k16–18); phone joining, expired link, not started, every check-in error (wrong tag, too early, already found, network, not joined) and offline (p01–07, p45–51).

## Decisions from Daniel's feedback (Dec 7)
- **No skipping.** Every Skip control is gone: the phone "Skip step" buttons and links, the skip confirm sheet, the skip penalty (+2:00) and the skip entries in the kiosk case log and success summary. The success screen now reads "N hints · hints are free". Steps are only completed by doing them (or by following the final hint).
- **Hint ladder ends in "Show me how".** Every step (and every phase: jigsaw/diff, piano find/play, riddle 7a/7b) has one gold hint button at the bottom, with a lightbulb icon. It reads "Hint" → "Another hint" → **"Show me how"**. Presses are unlimited and cost no time. The kiosk's hint button uses the same ladder and syncs with the phones.
  - **Riddles (1, 3, 5 find, 6, 7a, 7b):** hint 1 is vague, hint 2 is closer, and Show me how names the place and the action, e.g. "Look under Moose's food bowl and tap the tag on the bottom." When Show me how appears, the earlier hint cards are hidden so it stays on screen.
  - **Sliding puzzle:** 1 text nudge → 2 outlines the block to move → 3 adds the arrow for the exact move → **Show me how** plays the full solution from the current position, one arrow-highlighted move at a time ("Show me how · move 1 of 22: slide the scroll down"). **Next move →** plays that move on the board, and **← Back** undoes it. If the player moves a block themselves and it matches, the walkthrough advances; if not, it recomputes the solution from where they are.
  - **Jigsaw:** 1 text → 2 outlines the next loose piece in the tray and its spot on the board → **Show me how** places that piece for them. Each further press places one more.
  - **Spot the difference:** 1–2 text hints → **Show me how** draws a dashed circle around the piano in both photos. The player still taps it, so the find is theirs.
  - **Piano:** 1–2 text hints → **Show me how** shows "The word is BADGE" with the note sequence B → A → D → G → E (played notes ticked, next note outlined) and lights up the next key on the on-screen keyboard.
- **Name limit is 20 characters, only so names fit the leaderboard.** Daniel engraves the coasters himself, so the coaster doesn't set the limit. The "too long" copy now says "That's the 20-character limit, so the name fits on the leaderboard." Checked with "Grandma's Bone Squad" (20 characters): it fits on one line in the leaderboard rows, the rank screen and the claim field. The coaster preview shrinks its text to fit.

## Key decisions
1. **Sliding puzzle (Professor Layton style).**
   - 5×6 stone/wood tray. Pieces: the gold scroll (2×2), red 2×2 blocks, green L pieces, and grey 1×1 and 1×2 pieces. The scroll starts at top center and leaves through the bottom-center gap.
   - The layout was verified with a BFS solver (`tools/gen_layton.mjs`): it is solvable with a minimum of **22 cell moves** (19 piece moves), from 2,934 reachable states. That's hard enough to feel like Layton, and short enough for kids.
   - Move counter shows "0000". The hint ladder is described above. There's also Restart.
   - Controls: touch drag moves a block cell by cell. Keyboard users focus a block and use the arrow keys.
2. **Jigsaw.** Pieces snap only into their correct slot. A wrong drop slides back with "Not quite…", with no penalty. You can drag, or tap a piece and then tap a slot (better for accessibility and small hands). **Peek** lays the photo faintly under the board and counts as a hint.
3. **Spot the difference.** Tapping the piano's spot in either photo counts. A wrong tap leaves a soft ✕ and no penalty; after 2 wrong taps the hint "Look along the left wall" appears. **Pick from list** is the non-visual / motor fallback. Finding the piano is what sends players to the piano tag.
4. **Piano: tolerance rule.** **A wrong note never erases progress.** It shows "Heard F, need G" and waits. Pitch detection mishears (overtones, a dog barking), and wiping the word would punish kids. Mic denied → explanation plus the **on-screen keyboard**, which is also always one tap away. Each white key is about 50 px wide on a 390 px phone, just under the 56 px kiosk rule (phones normally use 44 px).
5. **Final code on the kiosk, not the phones.**
   - The keys are 200×104 px, well above 56. **Unlimited tries**, with a shake and "That's not Moose's code". There's no lockout because the bone is in hand.
   - **Pressing the keypad before step 7 is blocked** with "Nice try. The keypad opens at step 7." That stops repeat players, or whoever buried the bone, from skipping to the end.
   - If the kiosk is offline when Enter is pressed, **the time is fixed at that moment** and the code is checked on reconnect.
   - The correct code stops the clock and shows a celebration ("Case closed!"). Phones switch to "Head to the kiosk and enter the code from the bone" → "Clock stopped".
6. **Team name entered once.** After the finish, one screen takes the team name (the existing kiosk keyboard, 20-character limit). It shows a live engraved-coaster preview and a coaster stepper (1–8, default = number of players). The same name goes on the **leaderboard** and the **coasters**. The rank screen confirms it before "Save and engrave".
7. **One leaderboard per hunt.** The start screen is now a **hunt picker**; drafts are shown but disabled. The leaderboard view has a hunt switcher, the top 10 with times and dates, the team's own row highlighted, and a "…" row with the team's rank if it's outside the top 10. Empty ("No times yet. Be the first."), loading and error states are included.
8. **Phone basics kept:** "Can't scan? Type the 4 letters on the tag" backup, the hint ladder, check-in errors, offline banner, Moose's speech bubbles, the 7-segment progress bar, and reduced motion. The running code and digit reveals are gone.

## Accessibility
- Contrast: ink #2E2A26 on #F0EBE3 / #FFFDFA is about 12:1. Gold buttons use dark ink. Error text #8F3D28 on #F6E2DB is above 4.5:1.
- Tap targets: kiosk ≥56 px everywhere (keypad 104 px); phone buttons are 56 px tall, and puzzle blocks are 54 px cells.
- Every puzzle has a non-drag path: arrow keys for the slider, tap-tap for the jigsaw, a list for the difference, on-screen keys for the piano. Every step also has the hint ladder ending in "Show me how".
- Reduced motion (OS setting or the prototype toggle) turns off the shake, confetti burst, scroll unroll and slide animations. State changes stay readable through text.

## Data model notes for Dev
```
hunts(id, slug, title, status: draft|ready, final_code, created_at)
hunt_steps(hunt_id, n, type: riddle|slide|jigsaw|piano|collar|treasure, title, clue, clue_b, hints[3] /* last = "Show me how" */, beat, config jsonb)
hunt_tags(id, hunt_id, step_n, slug, letters4)        -- one or more per step (step 7 = back door)
hunt_sessions(id, hunt_id, started_at, stopped_at, step, paused_at, players jsonb)
leaderboard_entries(id, hunt_id, session_id, team_name varchar(20), seconds, finished_at)
coaster_claims(id, entry_id, team_name, count, status: queued|engraved)
```
- Ranking is per `hunt_id`. A new hunt is just new rows, with no code changes.
- Check the final code on the server; never send `final_code` to the client.
- The `config` jsonb holds the puzzle definition: slide layout, jigsaw photo URL, diff photo pair plus target box, piano word.

## Placeholders, labeled in the prototype
Riddle texts; piano word **BADGE** (A–G letters only); stand-in room photos (SVG labeled "STAND-IN PHOTO"); bone code **47372**; leaderboard seed rows. The hint texts are drafts.

## Open questions for Daniel
1. **Is Tinker's 3D-printed puzzle box still used?** The new ending is the bone code typed on the kiosk, so the box isn't in the flow. Should it hold the bone, or be dropped?
2. **Is the engraved coaster still on?** If so, is entering the name once (leaderboard plus coaster) OK, and how many coasters per team?
3. Final riddle texts for steps 1, 3, 6, 7a and 7b.
4. The piano word (A–G letters only: BADGE, CABBAGE, FACADE, DECADE…).
5. The real photos: your office/room shot and the copy with the piano edited out (same framing, about 4:3).
6. Wrong-note rule: I went with tolerance (keep progress). The other choice is to reset the word on a wrong note. Is tolerance OK?
7. How should coaster claims reach you: a kiosk list, a notification, or a Slack message?
