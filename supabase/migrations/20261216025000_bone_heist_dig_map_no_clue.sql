-- Dig map phase: no written clue — the map is the clue.
update public.hunt_steps s
set clue_b = null
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 7 and s.type = 'treasure';
