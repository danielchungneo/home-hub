-- Piano play: clearer badge riddle and Moose instructions on using the Start listening button.
update public.hunt_steps s
set config = jsonb_set(
  jsonb_set(
    coalesce(config, '{}'::jsonb),
    '{piano,clue}',
    to_jsonb(
      E'I''m the officer on duty and I never leave my post.\nI guard the house from mailmen, squirrels, and the occasional ghost.\nEvery cop pins a shiny one on their chest to prove they''re on the case.\nIts five letters are all musical notes. Play them, then find my hiding place.'::text
    )
  ),
  '{piano,lead}',
  to_jsonb(
    'Looks like the key to this puzzle is found through music. Turn the piano on and figure out the 5-letter word from the riddle below. When you''re ready to play the notes on the piano, tap "Start listening" below — hold your phone near the piano and play one note at a time!'::text
  )
)
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 5 and s.type = 'piano';
