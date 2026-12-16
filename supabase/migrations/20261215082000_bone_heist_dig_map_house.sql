-- Dig map copy: house/patio door + poop zone as danger zone.
update public.hunt_steps s
set
  clue_b = 'Go out the door onto the backyard patio, then follow the dotted path. Dig at the X next to the house. Stay out of the danger zone — Moose’s poop zone.',
  hints_b = '[
    "Exit the house through the patio door, then follow the dotted line left.",
    "The X is beside the house near the left fence — not in the striped danger zone.",
    "Dig right under the X, next to the house wall."
  ]'::jsonb
from public.hunts h
where s.hunt_id = h.id
  and h.slug = 'bone-heist'
  and s.n = 7
  and s.type = 'treasure';
