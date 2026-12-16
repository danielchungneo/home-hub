-- Finale: pull up the green drainage spout (not dig in dirt).
update public.hunt_steps s
set
  clue_b = 'Go out the door onto the backyard patio, then follow the dotted path. At the X, pull up the green drainage spout — the bone is underneath. Stay out of the danger zone — Moose’s poop zone.',
  hints_b = '[
    "Start at the top-left corner of the patio and follow the dotted line.",
    "The path loops through the yard on the left, then comes back down beside the house.",
    "Look for the green drainage spout. Pull it up — the bone is under it."
  ]'::jsonb,
  config = coalesce(config, '{}'::jsonb)
    || jsonb_build_object(
      'tagReveal', 'Face match confirmed. (Sort of.) Follow the map to the green spout.',
      'handoff', 'You found it! The code is on the bone. Please wash your hands. And maybe the bone.',
      'log', coalesce(config->'log', '{}'::jsonb) || jsonb_build_object(
        'b', 'Bone found! Bring the code to the hub'
      )
    )
from public.hunts h
where s.hunt_id = h.id
  and h.slug = 'bone-heist'
  and s.n = 7
  and s.type = 'treasure';
