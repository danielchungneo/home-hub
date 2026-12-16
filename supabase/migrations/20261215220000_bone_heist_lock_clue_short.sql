-- Suit lock: shorter Moose note; photo caption still explains the cards.
update public.hunt_steps s
set config = jsonb_set(
  coalesce(config, '{}'::jsonb),
  '{piano,lockClue}',
  to_jsonb(
    'Looks like there’s a code needed to unlock another clue. I bet there are more secrets in this room to find.'::text
  )
)
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 5 and s.type = 'piano';
