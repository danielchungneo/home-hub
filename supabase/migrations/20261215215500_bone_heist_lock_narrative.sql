-- Suit lock: Moose explains the code + photo differences hide the cards.
update public.hunt_steps s
set config = jsonb_set(
  coalesce(config, '{}'::jsonb),
  '{piano,lockClue}',
  to_jsonb(
    'Looks like there’s a code needed to unlock another clue. Compare this photo to the real room — each difference hides a playing card. Match each card’s number to its suit below.'::text
  )
)
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 5 and s.type = 'piano';
