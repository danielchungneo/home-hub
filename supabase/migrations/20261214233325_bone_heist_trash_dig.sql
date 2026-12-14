-- Bone Heist: replace panda tag with trash-can riddle; order becomes
-- food bowl → trash can → trash dig (slide) → torn photo (jigsaw) → …

-- Step 1 beat now points at the trash riddle, not the crate.
update public.hunt_steps set
  beat = 'Okay, yes, I was at my bowl. My next clue is… somewhere less dignified. Crime is hungry work.',
  config = jsonb_set(coalesce(config, '{}'::jsonb), '{log,done}', '"Food bowl found"'::jsonb, true)
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 1;

-- Step 2: trash-can riddle (replaces the old crate slide).
update public.hunt_steps set
  type = 'riddle',
  short = 'Trash can',
  kind = 'Riddle → tag',
  title = 'One man’s trash',
  clue = 'One man’s trash is a man’s best friend’s treasure.',
  clue_b = null,
  hints = '[
    "Still in the kitchen — not the bowl this time.",
    "Think about where leftovers and crumpled paper go.",
    "Look in the kitchen trash can and tap the tag inside."
  ]'::jsonb,
  diff_hints = '[]'::jsonb,
  play_hints = '[]'::jsonb,
  hints_b = '[]'::jsonb,
  beat = 'You found my stash. Dig carefully — I may have… recycled… a photo in there.',
  config = '{
    "placeholder": true,
    "log": {"done": "Trash can found"}
  }'::jsonb
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 2;

-- Step 3: trash dig sliding puzzle (replaces panda riddle).
update public.hunt_steps set
  type = 'slide',
  short = 'Trash dig',
  kind = 'Sliding block puzzle',
  title = 'Dig through the trash',
  clue = 'I hid a puzzle box in the scrap pile. Slide the junk around until the box drops into the trashcan at the bottom.',
  clue_b = null,
  hints = '[
    "The puzzle box only fits in the trashcan pocket at the bottom middle. Clear a path down the center.",
    "The outlined scrap is the one to move next.",
    "The outline and arrow show the exact next move."
  ]'::jsonb,
  diff_hints = '[]'::jsonb,
  play_hints = '[]'::jsonb,
  hints_b = '[]'::jsonb,
  beat = 'Gross. Effective. You pulled a torn photo out of my trash. Put it back together.',
  config = '{
    "log": {"done": "Puzzle box dug from the trash"},
    "slide": {
      "w": 4, "h": 8, "exit": 1, "goalY": 6, "theme": "trash",
      "walls": [[0,0],[3,0],[0,1],[3,1],[0,6],[3,6],[0,7],[3,7]],
      "pieces": [
        {"t": "box", "x": 1, "y": 0},
        {"t": "Lp", "x": 0, "y": 3},
        {"t": "Lo", "x": 2, "y": 3},
        {"t": "moon", "x": 1, "y": 4},
        {"t": "By", "x": 0, "y": 5},
        {"t": "Bg", "x": 3, "y": 5}
      ],
      "walkthrough": [
        {"i": 0, "mx": 0, "my": 1}, {"i": 4, "mx": 1, "my": 0}, {"i": 4, "mx": 1, "my": 0}, {"i": 4, "mx": 0, "my": 1},
        {"i": 3, "mx": 0, "my": 1}, {"i": 1, "mx": 0, "my": 1}, {"i": 4, "mx": 0, "my": 1}, {"i": 3, "mx": 0, "my": 1},
        {"i": 5, "mx": -1, "my": 0}, {"i": 2, "mx": 0, "my": 1}, {"i": 0, "mx": 0, "my": 1}, {"i": 0, "mx": -1, "my": 0},
        {"i": 2, "mx": 0, "my": -1}, {"i": 1, "mx": 1, "my": 0}, {"i": 2, "mx": 0, "my": -1}, {"i": 5, "mx": 1, "my": 0},
        {"i": 1, "mx": 1, "my": 0}, {"i": 0, "mx": 0, "my": 1}, {"i": 2, "mx": -1, "my": 0}, {"i": 2, "mx": 0, "my": -1},
        {"i": 0, "mx": 0, "my": -1}, {"i": 1, "mx": 0, "my": -1}, {"i": 2, "mx": 0, "my": -1}, {"i": 1, "mx": 0, "my": -1},
        {"i": 3, "mx": 0, "my": -1}, {"i": 3, "mx": 0, "my": -1}, {"i": 3, "mx": 1, "my": 0}, {"i": 0, "mx": 0, "my": 1},
        {"i": 0, "mx": 0, "my": 1}, {"i": 1, "mx": -1, "my": 0}, {"i": 3, "mx": 0, "my": -1}, {"i": 4, "mx": 0, "my": -1},
        {"i": 4, "mx": 0, "my": -1}, {"i": 4, "mx": 0, "my": -1}, {"i": 4, "mx": 1, "my": 0}, {"i": 0, "mx": 1, "my": 0},
        {"i": 0, "mx": 0, "my": 1}, {"i": 0, "mx": 0, "my": 1}
      ]
    }
  }'::jsonb
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 3;

-- Step 4: torn-photo jigsaw framing (same photo / grid).
update public.hunt_steps set
  kind = 'Jigsaw → room hunt',
  title = 'Put the torn photo back together',
  clue = 'You pulled a torn photo from the trash. Put the pieces back together, then compare it with the real room. Four things don’t match — each one hides a digit.',
  beat = 'Fine, you put my photo back together. Now look closer — and look at the real room.',
  config = jsonb_set(
    coalesce(config, '{}'::jsonb),
    '{log,done}',
    '"Torn photo rebuilt · hunt the room"'::jsonb,
    true
  )
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 4;

-- Reuse the old panda NFC sticker: relocate to trash can, bind to step 2.
update public.hunt_tags set
  step_n = 2,
  phase = null,
  label = 'Trash can'
where id = 'zn2th9g6hnm3fn'
  and hunt_id = (select id from public.hunts where slug = 'bone-heist');

-- Mid-run sessions on the old step shapes: clear puzzle phase noise.
update public.hunt_sessions s
set phase = null, hint_level = 0, updated_at = now()
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist'
  and s.status in ('running', 'paused', 'lobby')
  and s.step in (2, 3);
