-- Soften the piano-find compare clue: invite investigation without spoiling cards/piano.
update public.hunt_steps s
set clue = 'Sniff test: the room and the photo don’t smell the same. Find what’s different, then follow where that leads.'
from public.hunts h
where s.hunt_id = h.id
  and h.slug = 'bone-heist'
  and s.n = 5
  and s.type = 'piano';
