-- Jigsaw: Moose voice about the torn photo.
update public.hunt_steps s
set clue = 'You found the photo for my next clue, but it got torn up in the trash. We need to put it back together!'
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 4 and s.type = 'jigsaw';
