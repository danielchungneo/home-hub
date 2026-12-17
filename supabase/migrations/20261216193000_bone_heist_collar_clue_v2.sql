-- Collar step: tweak Moose's opening line about "Badge".
update public.hunt_steps s
set clue = E'Badge... badge... is that supposed to mean something to me? Where did I put that clue?\nI''ve checked the couch, my bed, and twice behind the trash can.\nI''ve sniffed every corner of this house and come up empty.\nIt must be close, because I can almost smell it.\nCome help me look. Maybe seeing you will jog my memory.'
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 6 and s.type = 'collar';
