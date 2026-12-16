-- Align dig instructions with the stylized backyard map.
update public.hunt_steps s
set
  clue_b = 'Step off the backyard patio and follow the dotted path. Dig at the X near the fence — and stay out of Moose’s personal zones.',
  hints_b = '[
    "Start at the patio, then follow the dotted line toward the left fence.",
    "The X is in the bottom-left corner of the yard, not in the pee or poop zones.",
    "Dig right under the X — shallow dirt near the fence corner."
  ]'::jsonb,
  config = jsonb_set(coalesce(config, '{}'::jsonb), '{treasure,mapUrl}', '"/hunt/stand-in/yard-map.svg"')
from public.hunts h
where s.hunt_id = h.id
  and h.slug = 'bone-heist'
  and s.n = 7
  and s.type = 'treasure';
