-- Reframe Bone Heist narrative: Moose lost his prized ball; players retrace his steps.
-- Slug stays bone-heist so join links / tags keep working.

update public.hunts set
  title = 'Moose''s Lost Ball',
  blurb = 'Moose lost his prized ball. Help him retrace his steps. Seven stops, one buried ball, about 35 minutes.',
  content = content || jsonb_build_object(
    'heroBlurb', 'Moose lost his prized ball somewhere around the house. He’s a good boy but a terrible rememberer, so you’ll have to retrace his steps. Seven stops, one buried ball, about 35 minutes.',
    'intro', 'I lost my prized ball. I remember bits and pieces, but not where I left it. Help me retrace my steps — seven stops, all the way to where I buried it. Bring the secret code on the ball back to the hub. The clock is ticking.',
    'coasterCaption', 'LOST BALL'
  )
where slug = 'bone-heist';

-- Step 1: food bowl — first place he looks
update public.hunt_steps set
  beat = 'Okay, yes — I always check my bowl when something goes missing. Next stop is… somewhere less dignified. Retracing is hungry work.',
  config = jsonb_set(coalesce(config, '{}'::jsonb), '{log,done}', '"Food bowl checked"'::jsonb, true)
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 1;

-- Step 2: trash — next place he sniffed
update public.hunt_steps set
  title = 'Where I scavenged',
  clue = 'When I lose a ball, I check every pile. One man’s trash is a dog’s best lead.',
  beat = 'You found where I sniffed next. Dig carefully — I may have… recycled… a photo of where I played.',
  config = jsonb_set(coalesce(config, '{}'::jsonb), '{log,done}', '"Trash can checked"'::jsonb, true)
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 2;

-- Step 3: trash dig
update public.hunt_steps set
  clue = 'I dropped a puzzle box in the scrap pile while looking. Slide the junk around until the box drops into the trashcan at the bottom.',
  beat = 'Gross. Effective. That torn photo is from where I was playing. Put it back together.',
  config = jsonb_set(coalesce(config, '{}'::jsonb), '{log,done}', '"Puzzle box dug from the trash"'::jsonb, true)
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 3;

-- Step 4: torn photo
update public.hunt_steps set
  clue = 'You pulled a torn photo from the trash — a place I played earlier. Put the pieces back together, then compare it with the real room. Four things don’t match — each one hides a digit.',
  beat = 'Fine, you rebuilt the scene. Now look closer — and look at the real room. That’s where I bounced next.',
  config = jsonb_set(coalesce(config, '{}'::jsonb), '{log,done}', '"Torn photo rebuilt · hunt the room"'::jsonb, true)
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 4;

-- Step 5: piano — keep puzzle mechanics; soft narrative beat
update public.hunt_steps set
  beat = 'Bravo. That word is my favorite thing to hear before fetch. It is not related to dogs. (It is.)'
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 5;

-- Step 6: find Moose for the last memory
update public.hunt_steps set
  title = 'Ask Moose',
  clue = 'I still can’t remember the last spot. Come find me — maybe seeing you will jog my memory.',
  hints = '["Moose was last seen near something soft.", "He wears a tag he can never take off.", "Find Moose and tap the tag on his collar."]'::jsonb,
  beat = 'You found me. Fine. I buried my ball outside, and now I only speak in riddles.',
  config = jsonb_set(coalesce(config, '{}'::jsonb), '{log,done}', '"Moose found · memory jogged"'::jsonb, true)
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 6;

-- Step 7: dig up the ball
update public.hunt_steps set
  short = 'Ball',
  title = 'Moose’s buried ball',
  beat = '',
  config = coalesce(config, '{}'::jsonb)
    || jsonb_build_object(
      'tagReveal', 'You found my door. I scratch it every morning when I want to play outside. Here’s where I buried the ball.',
      'handoff', 'You found it! The code is on the ball. Please wash your hands. And maybe the ball.',
      'log', jsonb_build_object(
        'a', 'Back door found · dig clue unlocked',
        'b', 'Ball dug up! Bring the code to the hub',
        'done', 'Moose’s code accepted · clock stopped'
      )
    )
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 7;
