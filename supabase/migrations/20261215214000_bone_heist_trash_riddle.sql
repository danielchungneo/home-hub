-- Trash-can riddle: longer dog-voice verse.
update public.hunt_steps s
set clue = E'When my bone goes missing, I know where to dig.\nIt''s full of good smells, and the lid isn''t big.\nMy humans say "NO!" when I''m nosing inside.\nLook in the spot where the leftovers hide.'
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 2;
