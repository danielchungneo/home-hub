-- Collar clue: bridge from piano BADGE into “under my nose” / find Moose.
update public.hunt_steps s
set clue = 'You earned the badge — good detective work. I hid the next clue for myself right under my nose, but I can’t remember where. Come find me — maybe seeing you will jog my memory.'
from public.hunts h
where s.hunt_id = h.id
  and h.slug = 'bone-heist'
  and s.n = 6
  and s.type = 'collar';
