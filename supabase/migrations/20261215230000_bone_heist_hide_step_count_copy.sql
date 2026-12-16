-- Remove "seven stops" / step-count wording from player-facing hunt blurbs.
-- Keep the Lost Bone framing and friendly intro (no step totals).
update public.hunts set
  blurb = 'Moose lost his prized bone. Help him retrace his steps — about 35 minutes.',
  content = content || jsonb_build_object(
    'heroBlurb', 'Moose lost his prized bone somewhere around the house. He’s a good boy but a terrible rememberer, so you’ll have to retrace his steps until you find it.',
    'intro', $intro$Hi human! I seem to have misplaced my favorite bone, and I really need your help to find it. Lucky for you, I always leave myself clues so I can remember where I put it. Unfortunately, I'm not the best detective — so I need you to help decipher them! I found the first clue all on my own, so when you're ready, we can read it together!$intro$,
    'coasterCaption', 'LOST BONE'
  )
where slug = 'bone-heist';
