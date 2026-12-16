-- Final yard-map hint in Moose’s voice.
update public.hunt_steps s
set hints_b = '[
  "Start at the top-left corner of the patio and follow the dotted line.",
  "The path loops through the yard on the left, then comes back down beside the house.",
  "That’s it — you found the map I made. Now I remember: I hid it in the backyard somewhere. Use the map to find the spot. I think I hid it under a green drainage spout."
]'::jsonb
from public.hunts h
where s.hunt_id = h.id
  and h.slug = 'bone-heist'
  and s.n = 7
  and s.type = 'treasure';
