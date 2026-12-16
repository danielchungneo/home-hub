-- Collar clue: Moose riffs on BADGE → tip-of-tongue → under my nose → come find me.
update public.hunt_steps s
set clue = 'Badge… huh. Can’t remember why I’d use that word to find the next clue. It’s right on the tip of my tongue — I feel like I hid something almost in plain sight, right under my nose. Come find me, and maybe it’ll jog my memory.'
from public.hunts h
where s.hunt_id = h.id
  and h.slug = 'bone-heist'
  and s.n = 6
  and s.type = 'collar';
