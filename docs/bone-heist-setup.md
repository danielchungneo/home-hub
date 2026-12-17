# Moose's Lost Bone — setup & content

Working checklist for finishing the hunt (slug still `bone-heist`). Seeded values are filled in; anything still stand-in or physical is marked **TODO** with space to edit.

**Story:** Moose lost his prized bone. Each step retraces where he went until you find it under a green drainage spout.  
**Target length:** ~35 minutes · **Steps:** 7 · **Final code (seeded):** `47372`  
**Phone base:** `https://chung-smart-home.vercel.app`  
**Tag URL pattern:** `https://chung-smart-home.vercel.app/api/hunt/tag?t=<id>`

Change live copy in Supabase (`hunt_steps`, `hunt_tags`, `hunt_secrets`) or via a follow-up migration after you finalize this doc.

---

## Status overview

| Area | Status | Notes |
|---|---|---|
| Software (DB, kiosk, phone, API) | Done | |
| NFC tags programmed & placed | TODO | |
| Scan stickers on tags | TODO | Reusable circular stickers (not Moose-themed) |
| Room photos (jigsaw + lock) | Done | `piano-circled.png` (step 4 jigsaw & 5a find) + `music-room.png` (step 5b lock differences) |
| Room differences + playing cards | TODO | Place 9♠ 2♦ 5♣ 4♥ on the four odd objects |
| Piano suit lock | Done | Code `9254` (♠♦♣♥) after piano NFC |
| Final yard map / spout copy | Done | Green drainage spout under the X; bone underneath |
| Piano word | TODO | Seeded as `BADGE` (placeholder) |
| Physical bone + code | TODO | |
| Coaster fulfillment | TODO | Hub claims the name; delivery TBD |
| Production deploy hygiene | TODO | `.vercelignore`, env vars, delete old `hunt-play` |

---

## How a run works

1. Hub: **More → Games → Open the lobby** (Moose's Lost Bone).
2. Phones scan the lobby QR → name + color → wait.
3. Host taps **Begin the hunt** (shared clock).
4. Phones share one step/phase. Any phone can solve or check in.
5. Hints are shared and add **+1:00** each (with confirmation). No skip.
6. No NFC? Type the tag’s **4 letters** on the phone.
7. End: pull up the green spout → get the bone → enter 5-digit code on the hub keypad → name the team → leaderboard / coaster.

---

## Intro (kiosk / phone)

**Hero blurb (seeded):**  
Moose lost his prized bone somewhere around the house. He’s a good boy but a terrible rememberer, so you’ll have to retrace his steps until you find it.

**Moose intro (seeded):**  
Hi human! I seem to have misplaced my favorite bone, and I really need your help to find it. Lucky for you, I always leave myself clues so I can remember where I put it. Unfortunately, I'm not the best detective — so I need you to help decipher them! I found the first clue all on my own, so when you're ready, we can read it together!

**Your final intro (optional edit):**

```
TODO:




```

**Coaster caption (seeded):** `LOST BALL`  
**Your caption:** `________________`

---

## Tag roster

Program each NFC tab, cover with a scan sticker, place at the spot.

| Spot | Tag ID | Letters | Step | Phase | Placed? | Stickered? |
|---|---|---|---|---|---|---|
| Food bowl | `rkj2szs96bavn3` | `NKQA` | 1 | — | [ ] | [ ] |
| Trash can | `zn2th9g6hnm3fn` | `YXFL` | 2 | — | [ ] | [ ] |
| Piano | `fpqjpqaqi9tb5r` | `FAYK` | 5 | find | [ ] | [ ] |
| Moose’s collar | `bm6x9sunxpaa4a` | `QDQX` | 6 | — | [ ] | [ ] |
| Bathroom (decoy) | `amb9bxujqtzi43` | `XFHV` | — | — | [ ] | [ ] |

~~Back door `aq8hcia6x5yqyf` / `FVRD`~~ — retired (step 7a is now the Moose selfie, not an NFC gate).

**Placement notes:**

```
TODO: exact mounting / hide spots





```

---

## Step 1 — Food bowl (riddle → NFC)

| | |
|---|---|
| Type | `riddle` |
| Title | Where dinner waits |
| Kind | Riddle → tag |
| Tag | Food bowl · `NKQA` |

**Clue (seeded):**  
I'm a table for one with a bowl on my back.  
Three times a day I serve up the four-legged boy's snack.  
The dish just sits pretty, I do all the work.  
Look underneath me, where your next clue lurks.

**Your clue:**

```
I'm empty most hours, yet I'm never ignored.
I'm a table with no legs for a four-legged lord.
Breakfast and supper, I serve without fail.
Turn me over for your next trail.
```

**Hints (seeded):**
1. It’s in the kitchen, down near the floor.
2. Not the metal dish itself — the stand that holds it.
3. Look under the stand that holds Moose’s food bowl and tap the tag.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Kiosk beat after solve (seeded):**  
Okay, yes — I always check my bowl when something goes missing. Next stop is… somewhere less dignified. Retracing is hungry work.

**Your beat:**

```
TODO:

```

**What players do:** Find the bowl → flip it → tap tag (or enter letters) → advance.

---

## Step 2 — Trash can (riddle → NFC)

| | |
|---|---|
| Type | `riddle` |
| Title | Where I scavenged |
| Kind | Riddle → tag |
| Tag | Trash can · `YXFL` |

**Clue (seeded):**  
When my bone goes missing, I know where to dig.  
It's full of good smells, and the lid isn't big.  
My humans say "NO!" when I'm nosing inside.  
Look behind the spot where the leftovers hide.

**Your clue:**

```
TODO:




```

**Hints (seeded):**
1. Still in the kitchen — not the bowl this time.
2. Think about where leftovers and crumpled paper go.
3. Look behind the kitchen trash can and tap the tag on the back.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Kiosk beat (seeded):**  
You found where I sniffed next. Dig carefully — I may have… recycled… a photo of where I played.

**Your beat:**

```
TODO:

```

**What players do:** Kitchen trash → tap tag behind/on the back → unlock trash dig puzzle.

---

## Step 3 — Trash dig (sliding-block puzzle)

| | |
|---|---|
| Type | `slide` |
| Title | Dig through the trash |
| Kind | Sliding block puzzle |
| Board | 4×8 cross · cartoon trash theme · 2×2 puzzle box into bottom bin |

**Clue (seeded, Moose says):**  
Ohh yeah, I was digging around in the trash and must have dropped the next clue in there. You need to solve this puzzle to help me get the next clue out of the trash. Slide the junk around until the box drops into the trashcan at the bottom.

**Your clue (optional):**

```
TODO:

```

**Hints (seeded):**
1. Text — clear a path down the center to the trashcan.
2. Outlines the next scrap to move.
3. Outline + arrow for the exact move.
4. Full “Show me how” walkthrough (38 moves from start).

**What players do:** Solve on any phone. After the box drops in, phones reveal a torn photo and open the jigsaw.

**Host notes:**

```
TODO: (layout is fixed in DB config; only touch if redesigning the puzzle)

```

---

## Step 4 — Torn photo (jigsaw only)

| | |
|---|---|
| Type | `jigsaw` |
| Title | Put the torn photo back together |
| Kind | Jigsaw → room hunt |
| Phases | `jig` (then advances to step 5) |
| Photo | `/hunt/stand-in/piano-circled.png` |

**Clue (seeded, Moose says):**  
You found the photo for my next clue, but it got torn up in the trash. We need to put it back together!

**Your clue:**

```
TODO:

```

**Grid (seeded):** 4×3  

**Hints (seeded):**
1. Corners first: look for the green wall and the ceiling fan.
2. Match big shapes: the desk, the piano, the white cat tower.
3. Still stuck? Look for Moose in the sweater — that piece is near the middle.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Kiosk beat (seeded):**  
Nice! You put the photo back together — looks like the piano is circled.

**What players do:** Rebuild the photo on any phone → hunt advances to step 5 (circled-piano photo stays on screen to show where to go).

---

## Step 5 — Piano (room hunt → suit lock → spell word)

| | |
|---|---|
| Type | `piano` |
| Title | Spell it on the piano |
| Kind | Piano lock + mic |
| Phases | `find` → `lock` → `play` |
| Tag | Piano · `FAYK` |
| Lock code (seeded) | `9254` (♠ ♦ ♣ ♥) |
| Your lock code | `_______` (update `config.piano.lockCode` + suit order) |

### Differences in the photo (vs real room)

| Object in photo | Card | Digit | Placed? |
|---|---|---|---|
| Elephant picture | 9 of spades | 9 | [ ] |
| Red drawer | 2 of diamonds | 2 | [ ] |
| Black piano | 5 of clubs | 5 | [ ] |
| Blue cat tower | 4 of hearts | 4 | [ ] |

**Card hide notes:**

```
TODO: exact hide spots on/near each object





```

### 5a — Find (find the room & piano)

**Clue (seeded, Moose says):**  
Hey I know this room, let's go find it! Looks like the next clue has something to do with a piano.

**Your clue:**

```
Hey I know this room, let's go find it! Looks like the next clue has something to do with a piano.
```

**Hints (seeded):**
1. Look for the room with the dark green wall, the desks, and the white piano.
2. Check around the piano circled in the photo for a clue sticker.
3. Go to the room with the piano and tap the clue sticker on the piano.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**What players do:** Use the rebuilt circled-piano photo on the phone → find the room → tap piano NFC (or letters `FAYK`).

### 5b — Suit lock

Phone shows Moose’s note, the altered room photo (`/hunt/stand-in/music-room.png`, tap to enlarge), then four digit boxes with suit icons: **♠ ♦ ♣ ♥** → enter **9 2 5 4**.

Cards are hidden in the real room at each spot that differs from the altered photo.

**Lock clue (seeded):**  
Someone put a lock on this clue. Must have been Po playing games with us again. Looks like he left a photo that doesn't seem right. Maybe the photo will help us solve the combination to unlock the piano.

**Lock hints (seeded):**
1. Compare the photo to the real room — four things don’t match, and each one hides a playing card.
2. Check the elephant picture, the red drawer, the black piano, and the blue cat tower. Match each card’s number to its suit above the box.
3. Left to right: spades 9, diamonds 2, clubs 5, hearts 4.

**Your lock hints / suit order:**

```
TODO:

```

### 5c — Play

**Word (seeded):** `BADGE` → notes **B A D G E**  
**Your word (A–G letters only):** `________________`

**Moose lead (seeded):**  
Looks like the key to this puzzle is found through music. Turn the piano on and figure out the 5-letter word from the riddle below. When you're ready to play the notes on the piano, tap "Start listening" below — hold your phone near the piano and play one note at a time!

**Play riddle (seeded):**  
I'm the officer on duty and I never leave my post.  
I guard the house from mailmen, squirrels, and the occasional ghost.  
Every cop pins a shiny one on their chest to prove they're on the case.  
Its five letters are all musical notes. Play them, then find my hiding place.

Helper card: use the notes of the piano to solve the riddle; Start listening below.

**Your play clue:**

```
TODO:




```

**Play hints (seeded):**
1. It’s 5 letters, and only uses A to G.
2. Police officers wear one. Starts with B.
3. The word is BADGE. Play B, A, D, G, E.

**Your play hints:**
1. `TODO`
2. `TODO`
3. (auto UI)

**Kiosk beat (seeded):**  
Bravo. That word is my favorite thing to hear before fetch. It is not related to dogs. (It is.)

**What players do:** Unlock → play the word on the real piano (mic) or on-screen keys. Wrong notes don’t wipe progress.

---

## Step 6 — Ask Moose (moving NFC)

| | |
|---|---|
| Type | `collar` |
| Title | Ask Moose |
| Kind | Moving tag |
| Tag | Moose’s collar · `QDQX` |

**Clue (seeded, Moose says):**  
Badge... badge... is that supposed to mean something to me? Where did I put that clue?  
I've checked the couch, my bed, and twice behind the trash can.  
I've sniffed every corner of this house and come up empty.  
It must be close, because I can almost smell it.  
Come help me look. Maybe seeing you will jog my memory.

**Your clue:**

```
Badge... badge... is that supposed to mean something to me? Where did I put that clue?
I've checked the couch, my bed, and twice behind the trash can.
I've sniffed every corner of this house and come up empty.
It must be close, because I can almost smell it.
Come help me look. Maybe seeing you will jog my memory.
```

**Hints (seeded):**
1. Moose was last seen near something soft.
2. He wears a tag he can never take off.
3. Find Moose and tap the tag on his collar.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Kiosk beat (seeded):**  
You found me. Fine. I buried my bone outside, and now I only speak in riddles.

**Your beat:**

```
TODO:

```

**What players do:** Find Moose → tap collar tag.  
**Host: where he’ll usually be:**

```
TODO:

```

---

## Step 7 — Selfie unlocks dig map → hub

| | |
|---|---|
| Type | `treasure` |
| Title | Facial recognition |
| Kind | Selfie → dig map → code |
| Phases | `a` (selfie) → `b` (map + dig) → `dug` |
| Tag | none (collar on step 6 starts phase `a`) |

### 7a — Moose selfie (“facial recognition”)

After tapping Moose’s collar, phones open a jokey face-scan UI. Players take a selfie with Moose and submit it. The photo is saved to the Loo-vre (`bathroom_doodles`, comment `Selfie with Moose`) and the dig map unlocks.

**Clue (seeded):**  
The treasure map is locked behind facial recognition. Take a selfie with me — Moose — then submit it to unlock the dig map.

**Hints (seeded):**
1. Find Moose and get both of you in the frame.
2. Use the front camera, or pick a photo you already took with Moose.
3. Any clear selfie with Moose works — tap Submit to unlock the map.

**Host notes:**
- No real face detection — any submitted photo counts.
- Deploy edge function: `pnpm deploy:hunt-selfie`
- Selfies appear under More → Bathroom art (and the New-art popup).

### 7b — Yard map → green spout

**Clue B:** none — dig map only (no riddle card).

**Map image:** `/hunt/stand-in/yard-map.svg` (house, patio door, green spout marker left of house, striped danger/poop zone).

**Hints B (seeded):**
1. Start at the top-left corner of the patio and follow the dotted line.
2. The path loops through the yard on the left, then comes back down beside the house.
3. That’s it — you found the map I made. Now I remember: I hid it in the backyard somewhere. Use the map to find the spot. I think I hid it under a green drainage spout.

**Exact spot (host only):**

```
TODO: green drainage spout left of the house — bone tucked underneath after lifting the spout

```

**Physical prize:**

```
TODO: bone description, how the code is written on it, weatherproofing under the spout

```

Players tap **We found the bone!** on the phone (honor system — no outdoor tag).

### 7c — Hub code

**Handoff copy (seeded):**  
You found it! Go back inside and enter the code on the home hub to get a gift from me!

**Your handoff:**

```
TODO:

```

| | |
|---|---|
| Seeded final code | `47372` |
| Your final code | `_______` (update `hunt_secrets`) |

**What players do:** Type the 5 digits on the hub keypad → clock stops → name the team → leaderboard / coaster claim.

---

## Finish / prizes

**Leaderboard:** saved on the hub after a successful code.  
**Coaster caption (seeded):** `LOST BALL`

**Fulfillment plan:**

```
TODO: who engraves, materials, how claims get delivered, turnaround





```

---

## Deploy checklist (production)

- [ ] Vercel env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (API also accepts non-`VITE_` names)
- [ ] Add `.vercelignore` so `.env` / source secrets aren’t uploaded (`outputDirectory: "."`)
- [ ] Deploy phone app + `/api/hunt/*`
- [ ] Delete old Supabase function `hunt-play` if still deployed
- [ ] Smoke test: join → one tag → one puzzle → code entry
- [ ] Apply content updates to live DB from this doc

---

## Host cheat sheet (after you finalize)

| Step | Win condition | Tag / answer |
|---|---|---|
| 1 | NFC under food-bowl stand | letters: ______ |
| 2 | NFC behind trash can | letters: ______ |
| 3 | Puzzle box into trashcan pocket | phone |
| 4 | Rebuild torn music-room photo | phone |
| 5 | Cards → piano NFC → lock ______ → spell ______ | letters: ______ / notes: ______ |
| 6 | Collar NFC on Moose | letters: ______ |
| 7 | Selfie → dig map → hub code ______ | (no door tag) |

*(Fill after you lock content; seeded answers are in the tables above.)*
