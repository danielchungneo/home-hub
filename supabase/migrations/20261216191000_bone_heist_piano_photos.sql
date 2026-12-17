-- Swap jigsaw + room-find photo to Piano Circled, and show the altered music-room photo on the piano lock screen.

update public.hunt_steps s
set
  hints = '[
    "Corners first: look for the green wall and the ceiling fan.",
    "Match big shapes: the desk, the piano, the white cat tower.",
    "Still stuck? Look for Moose in the sweater — that piece is near the middle."
  ]'::jsonb,
  beat = 'Nice! You put the photo back together — looks like the piano is circled.',
  config = jsonb_set(
    coalesce(config, '{}'::jsonb),
    '{jigsaw,photoUrl}',
    to_jsonb('/hunt/stand-in/piano-circled.png'::text)
  )
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 4 and s.type = 'jigsaw';

update public.hunt_steps s
set
  clue = 'Hey I know this room, let''s go find it! Looks like the next clue has something to do with a piano.',
  hints = '[
    "Look for the room with the dark green wall, the desks, and the white piano.",
    "Check around the piano circled in the photo for a clue sticker.",
    "Go to the room with the piano and tap the clue sticker on the piano."
  ]'::jsonb,
  diff_hints = '[
    "Compare the photo to the real room — four things don’t match, and each one hides a playing card.",
    "Check the elephant picture, the red drawer, the black piano, and the blue cat tower. Match each card’s number to its suit above the box.",
    "Left to right: spades 9, diamonds 2, clubs 5, hearts 4."
  ]'::jsonb,
  config = jsonb_set(
    jsonb_set(
      coalesce(config, '{}'::jsonb),
      '{piano,lockPhotoUrl}',
      to_jsonb('/hunt/stand-in/music-room.png'::text)
    ),
    '{piano,lockClue}',
    to_jsonb(
      'Someone put a lock on this clue. Must have been Po playing games with us again. Looks like he left a photo that doesn''t seem right. Maybe the photo will help us solve the combination to unlock the piano.'::text
    )
  )
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 5 and s.type = 'piano';
