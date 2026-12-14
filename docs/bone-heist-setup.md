# The Great Bone Heist — setup & content

Working checklist for finishing the hunt. Seeded values are filled in; anything still stand-in or physical is marked **TODO** with space to edit.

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
| Real room photo (step 4 jigsaw) | Done | `music-room.png` (Moose in the music room) |
| Room differences + playing cards | TODO | Place 9♠ 2♦ 5♣ 4♥ on the four odd objects |
| Piano suit lock | Done | Code `9254` (♠♦♣♥) after piano NFC |
| Final riddle / dig copy | TODO | Seeded placeholders; marked TBD on phone |
| Piano word | TODO | Seeded as `BADGE` (placeholder) |
| Physical bone + code | TODO | |
| Coaster fulfillment | TODO | Hub claims the name; delivery TBD |
| Production deploy hygiene | TODO | `.vercelignore`, env vars, delete old `hunt-play` |

---

## How a run works

1. Hub: **More → Games → Open the lobby** (Bone Heist).
2. Phones scan the lobby QR → name + color → wait.
3. Host taps **Begin the hunt** (shared clock).
4. Phones share one step/phase. Any phone can solve or check in.
5. Hints are free and shared. No skip.
6. No NFC? Type the tag’s **4 letters** on the phone.
7. End: dig up the bone → enter 5-digit code on the hub keypad → name the team → leaderboard / coaster.

---

## Intro (kiosk / phone)

**Hero blurb (seeded):**  
Moose stole the Golden Bone. He’s a good boy but a terrible criminal, so he left a trail of clues. Seven steps, one buried treasure, about 35 minutes.

**Moose intro (seeded):**  
I took the Golden Bone. I regret nothing. I left seven clues because I am a gentleman. Follow them all the way to my buried treasure, then bring my secret code back to the hub. The clock is ticking.

**Your final intro (optional edit):**

```
TODO:




```

**Coaster caption (seeded):** `BONE HEIST`  
**Your caption:** `________________`

---

## Tag roster

Program each NFC tab, cover with a scan sticker, place at the spot.

| Spot | Tag ID | Letters | Step | Phase | Placed? | Stickered? |
|---|---|---|---|---|---|---|
| Food bowl | `rkj2szs96bavn3` | `NKQA` | 1 | — | [ ] | [ ] |
| Panda picture | `zn2th9g6hnm3fn` | `YXFL` | 3 | — | [ ] | [ ] |
| Piano | `fpqjpqaqi9tb5r` | `FAYK` | 5 | find | [ ] | [ ] |
| Moose’s collar | `bm6x9sunxpaa4a` | `QDQX` | 6 | — | [ ] | [ ] |
| Back door | `aq8hcia6x5yqyf` | `FVRD` | 7 | a | [ ] | [ ] |
| Bathroom (decoy) | `amb9bxujqtzi43` | `XFHV` | — | — | [ ] | [ ] |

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
I eat here twice a day, but I never do the dishes. Flip over the place my dinner waits.

**Your clue:**

```
TODO:




```

**Hints (seeded):**
1. It’s in the kitchen, down near the floor.
2. It’s where my dinner waits, and you have to turn it over.
3. Look under Moose’s food bowl and tap the tag on the bottom.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Kiosk beat after solve (seeded):**  
Okay, yes, I was at my bowl. I also locked my next clue in a crate puzzle. Crime is hungry work.

**Your beat:**

```
TODO:

```

**What players do:** Find the bowl → flip it → tap tag (or enter letters) → advance.

---

## Step 2 — Crate (sliding-block puzzle)

| | |
|---|---|
| Type | `slide` |
| Title | Slide the scroll out |
| Kind | Sliding block puzzle |
| Board | 5×6 · exit at bottom center · scroll starts at top |

**Clue (seeded):**  
My next clue is rolled up in a scroll at the top of my toy crate. Slide the blocks until the scroll can drop out of the gap at the bottom.

**Your clue (optional):**

```
TODO:

```

**Hints (seeded):**
1. Text — clear the middle column for the exit.
2. Outlines the next piece to move.
3. Outline + arrow for the exact move.
4. Full “Show me how” walkthrough (~22 moves from start).

**What players do:** Solve on any phone (drag / arrow keys). Scroll unrolls into the next clue.

**Host notes:**

```
TODO: (layout is fixed in DB config; only touch if redesigning the puzzle)

```

---

## Step 3 — Panda picture (riddle → NFC)

| | |
|---|---|
| Type | `riddle` |
| Title | Up where the work gets done |
| Kind | Riddle → tag |
| Tag | Panda picture · `YXFL` |

**Clue (seeded):**  
Climb the stairs to the room where the work gets done. A black-and-white friend hangs on the wall, munching bamboo all day. Tap behind them.

**Your clue:**

```
TODO:




```

**Hints (seeded):**
1. It’s on the second floor.
2. It’s a room with a desk, and a black-and-white picture on the wall.
3. Go up to Daniel’s office and tap the tag on the panda picture.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Kiosk beat (seeded):**  
The panda saw everything. Unfortunately, the panda is a picture.

**Your beat:**

```
TODO:

```

**What players do:** Go upstairs → office → tap tag on/behind panda picture.

---

## Step 4 — Photo (jigsaw only)

| | |
|---|---|
| Type | `jigsaw` |
| Title | Put the room back together |
| Kind | Jigsaw → room hunt |
| Phases | `jig` (then advances to step 5) |
| Photo | `/hunt/stand-in/music-room.png` |

**Clue (seeded):**  
I tore up a photo of this room. Put it back together, then compare it with the real room. Four things don’t match — each one hides a digit.

**Your clue:**

```
TODO:

```

**Grid (seeded):** 4×3  

**Hints (seeded):**
1. Corners first: look for the green wall and the ceiling fan.
2. Match big shapes: the desk, the piano, the blue tower.
3. Still stuck? Look for Moose in the sweater — that piece is near the middle.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Kiosk beat (seeded):**  
Fine, you put my photo back together. Now look closer — and look at the real room.

**What players do:** Rebuild the photo on any phone → hunt advances to step 5 (photo stays on screen as a reference).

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

### 5a — Find (compare photo to room)

**Clue (seeded):**  
Four things in the photo don’t match the real room. Find the playing cards they hide, then tap the tag on the piano.

**Your clue:**

```
TODO:

```

**Hints (seeded):**
1. Compare the photo to the real room — four things don’t match.
2. Check the elephant picture, the red drawer, the black piano, and the blue cat tower.
3. Each odd thing hides a playing card. When you have all four digits, tap the tag on the piano.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**What players do:** Use the rebuilt photo on the phone → find the four cards in the real room → tap piano NFC (or letters `FAYK`).

### 5b — Suit lock

Phone shows four digit boxes with suit icons above them: **♠ ♦ ♣ ♥** → enter **9 2 5 4**.

**Lock clue (seeded):**  
The cards you found are the combination. Match each digit to its suit.

**Lock hints (seeded):**
1. The icons under the boxes are the suit order, left to right.
2. One digit per suit: the number on the card you found for that suit.
3. Left to right: spades 9, diamonds 2, clubs 5, hearts 4.

**Your lock hints / suit order:**

```
TODO:

```

### 5c — Play

**Word (seeded, placeholder):** `BADGE` → notes **B A D G E**  
**Your word (A–G letters only):** `________________`

**Play clue (seeded):**  
Every detective wears one on their chest. Spell it with piano notes: each key’s letter is a letter of the word.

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
Bravo. That word is my favorite thing. It is not related to dogs. (It is.)

**What players do:** Unlock → play the word on the real piano (mic) or on-screen keys. Wrong notes don’t wipe progress.

---

## Step 6 — Catch Moose (moving NFC)

| | |
|---|---|
| Type | `collar` |
| Title | Catch Moose |
| Kind | Moving tag |
| Tag | Moose’s collar · `QDQX` |

**Clue (seeded):**  
I keep my last secret somewhere I can never lose it. Come find me, if you can.

**Your clue:**

```
TODO:




```

**Hints (seeded):**
1. Moose was last seen near something soft.
2. He wears his secret, and he can never take it off.
3. Find Moose and tap the tag on his collar.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Kiosk beat (seeded):**  
You caught me. Fine. But my treasure is buried, and I only speak in riddles now.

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

## Step 7 — Buried treasure (two riddles → dig → hub)

| | |
|---|---|
| Type | `treasure` |
| Title | Moose’s buried treasure |
| Kind | Double riddle → dig → code |
| Phases | `a` → `b` → `dug` |
| Tag | Back door · `FVRD` (phase a only) |

### 7a — Back door

**Clue (seeded):**  
I go out to sniff the grass but I never use the handle. Find the door I scratch, and tap its tag.

**Your clue:**

```
TODO:




```

**Hints (seeded):**
1. The riddle is about a door I use to get outside.
2. I scratch it every morning when I want to go out.
3. Go to the back door and tap the tag on it.

**Your hints:**
1. `TODO`
2. `TODO`
3. `TODO`

**Tag reveal (seeded):**  
You found my door. I scratch it every morning. Here’s where I dug.

**Your tag reveal:**

```
TODO:

```

### 7b — Dig

**Clue B (seeded):**  
Out the door, then turn to the side where the sun goes down. Count three big steps from the fence, and dig where the dirt looks too fresh.

**Your dig clue:**

```
TODO:




```

**Hints B (seeded):**
1. Out the back door, turn toward where the sun sets.
2. It’s the left side of the house, in the backyard, near the fence.
3. Dig in the backyard on the left side of the house, three big steps from the fence.

**Your hints B:**
1. `TODO`
2. `TODO`
3. `TODO`

**Exact dig spot (host only):**

```
TODO:





```

**Physical prize:**

```
TODO: bone / box description, how the code is written on it, dig depth, weatherproofing




```

Players tap **We dug up the bone!** on the phone (honor system — no outdoor tag).

### 7c — Hub code

**Handoff copy (seeded):**  
Fine. You found my treasure. The code is on the bone. Please wash your hands. And the bone.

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
**Coaster caption (seeded):** `BONE HEIST`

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
| 1 | NFC under food bowl | letters: ______ |
| 2 | Scroll out bottom gap | phone |
| 3 | NFC on panda picture | letters: ______ |
| 4 | Rebuild music-room photo | phone |
| 5 | Cards → piano NFC → lock ______ → spell ______ | letters: ______ / notes: ______ |
| 6 | Collar NFC on Moose | letters: ______ |
| 7 | Back door → dig → hub code ______ | letters: ______ |

*(Fill after you lock content; seeded answers are in the tables above.)*
