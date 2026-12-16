-- Prize is a buried bone again (not a ball).
update public.hunts
set
  title = 'Moose''s Lost Bone',
  blurb = 'Moose lost his prized bone. Help him retrace his steps. Seven stops, one buried bone, about 35 minutes.',
  content = content
    || jsonb_build_object(
      'heroBlurb', 'Moose lost his prized bone somewhere around the house. He’s a good boy but a terrible rememberer, so you’ll have to retrace his steps. Seven stops, one buried bone, about 35 minutes.',
      'intro', 'I lost my prized bone. I remember bits and pieces, but not where I left it. Help me retrace my steps — seven stops, all the way to where I buried it. Bring the secret code on the bone back to the hub. The clock is ticking.',
      'coasterCaption', 'LOST BONE'
    )
where slug = 'bone-heist';

update public.hunt_steps s
set clue = 'When I lose a bone, I check every pile. One man’s trash is a dog’s best lead.'
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 2;

update public.hunt_steps s
set beat = 'You found me. Fine. I buried my bone outside, and now I only speak in riddles.'
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 6;

update public.hunt_steps s
set
  config = coalesce(config, '{}'::jsonb)
    || jsonb_build_object(
      'tagReveal', 'Face match confirmed. (Sort of.) Here is where I buried the bone.',
      'handoff', 'You found it! The code is on the bone. Please wash your hands. And maybe the bone.',
      'log', coalesce(config->'log', '{}'::jsonb) || jsonb_build_object(
        'b', 'Bone dug up! Bring the code to the hub'
      )
    )
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.n = 7 and s.type = 'treasure';
