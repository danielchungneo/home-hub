-- Trash dig slide: Moose voice clue.
update public.hunt_steps s
set clue = 'Ohh yeah, I was digging around in the trash and must have dropped the next clue in there. You need to solve this puzzle to help me get the next clue out of the trash. Slide the junk around until the box drops into the trashcan at the bottom.'
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 3 and s.type = 'slide';
