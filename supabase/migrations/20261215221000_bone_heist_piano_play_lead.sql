-- Piano play: Moose lead + riddle card; drop Word TBD placeholder.
update public.hunt_steps s
set config = jsonb_set(
  jsonb_set(
    coalesce(config, '{}'::jsonb),
    '{piano,lead}',
    to_jsonb(
      'Looks like the key to this puzzle is found through music. Turn that piano on and solve the riddle!'::text
    )
  ),
  '{piano,placeholder}',
  'false'::jsonb
)
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 5 and s.type = 'piano';
