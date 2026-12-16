-- Food bowl step: tag is under the stand, not the metal dish.
update public.hunt_steps s
set
  clue = E'I''m a table for one with a bowl on my back.\nThree times a day I serve up the four-legged boy''s snack.\nThe dish just sits pretty, I do all the work.\nLook underneath me, where your next clue lurks.',
  hints = '["It’s in the kitchen, down near the floor.", "Not the metal dish itself — the stand that holds it.", "Look under the stand that holds Moose’s food bowl and tap the tag."]'::jsonb
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 1;
