-- Piano BADGE play clue: officer riddle verse.
update public.hunt_steps s
set config = jsonb_set(
  coalesce(config, '{}'::jsonb),
  '{piano,clue}',
  to_jsonb(
    E'I''m the officer on duty and I never leave my post.\nI guard the house from mailmen, squirrels, and the occasional ghost.\nEvery cop must flash one to prove they''re on the case.\nPlay the notes to spell it, then find my hiding place.'::text
  )
)
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 5 and s.type = 'piano';
