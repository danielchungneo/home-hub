-- Trash-can tag moved to the back of the trash can: update riddle & final hint.
update public.hunt_steps s
set
  clue = E'When my bone goes missing, I know where to dig.\nIt''s full of good smells, and the lid isn''t big.\nMy humans say "NO!" when I''m nosing inside.\nLook behind the spot where the leftovers hide.',
  hints = jsonb_build_array(
    'Still in the kitchen — not the bowl this time.',
    'Think about where leftovers and crumpled paper go.',
    'Look behind the kitchen trash can and tap the tag on the back.'
  )
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 2;
