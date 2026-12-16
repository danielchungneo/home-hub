-- Room hunt (piano find): Moose voice about the off photo.
update public.hunt_steps s
set clue = 'Hey I know that room, some things seem off about that picture... Po must have been messing with it. Let''s find this room and do some investigating.'
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 5 and s.type = 'piano';
