-- Bone Heist step 1: final food-bowl riddle copy.
update public.hunt_steps set
  clue = $clue$I'm empty most hours, yet I'm never ignored.
I'm a table with no legs for a four-legged lord.
Breakfast and supper, I serve without fail.
Turn me over for your next trail.$clue$
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 1;
