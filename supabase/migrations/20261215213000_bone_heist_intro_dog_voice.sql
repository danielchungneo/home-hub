-- Friendlier dog-voice intro on the phone home screen.
update public.hunts
set content = content
  || jsonb_build_object(
    'intro',
    'Hi human! I seem to have misplaced my favorite bone, and I really need your help to find it. Lucky for you, I always leave myself clues so I can remember where I put it. Unfortunately, I''m not the best detective — so I need you to help decipher them! I found the first clue all on my own, so when you''re ready, we can read it together!'
  )
where slug = 'bone-heist';
