-- Hub handoff: Moose invites players inside for a gift.
update public.hunt_steps s
set config = coalesce(config, '{}'::jsonb)
  || jsonb_build_object(
    'handoff',
    'You found it! Go back inside and enter the code on the home hub to get a gift from me!'
  )
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 7 and s.type = 'treasure';
