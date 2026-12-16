-- Bone Heist step 7: replace back-door riddle with Moose selfie → dig map.
-- Treasure phase `a` advances via hunt_puzzle_solved (selfie), not the door tag.

-- Allow selfie submit to unlock dig map (phase a → b).
create or replace function public.hunt_puzzle_solved(p_device_token text, p_step integer, p_phase text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me public.hunt_session_players%rowtype;
  s public.hunt_sessions%rowtype;
  step_type text;
begin
  select * into me from public.hunt_session_players where device_token = coalesce(p_device_token, '');
  if me.id is null then
    return jsonb_build_object('ok', false, 'reason', 'nojoin');
  end if;
  select * into s from public.hunt_sessions where id = me.session_id for update;
  if s.status not in ('running', 'paused') then
    return jsonb_build_object('ok', false, 'reason', s.status, 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  if s.step <> p_step or s.phase is distinct from p_phase then
    return jsonb_build_object('ok', true, 'stale', true, 'state', public._hunt_phone_payload(s.id, me.id));
  end if;

  select type into step_type from public.hunt_steps where hunt_id = s.hunt_id and n = s.step;
  if step_type = 'slide' and s.phase is null then
    perform public._hunt_advance(s.id, me.id, 'puzzle_solved');
  elsif step_type = 'jigsaw' and s.phase = 'jig' then
    perform public._hunt_advance(s.id, me.id, 'puzzle_solved');
  elsif step_type = 'piano' and s.phase = 'play' then
    perform public._hunt_advance(s.id, me.id, 'puzzle_solved');
  elsif step_type = 'treasure' and s.phase = 'a' then
    perform public._hunt_set_phase(s.id, 'b', me.id);
  elsif step_type = 'treasure' and s.phase = 'b' then
    perform public._hunt_set_phase(s.id, 'dug', me.id);
  else
    return jsonb_build_object('ok', false, 'reason', 'not_a_puzzle', 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  return jsonb_build_object('ok', true, 'state', public._hunt_phone_payload(s.id, me.id));
end;
$$;

-- Retire the back-door NFC gate for phase a (keep decoy tags elsewhere untouched).
delete from public.hunt_tags t
using public.hunts h
where t.hunt_id = h.id
  and h.slug = 'bone-heist'
  and t.step_n = 7
  and t.phase = 'a';

update public.hunt_steps s
set
  short = 'Selfie',
  kind = 'Selfie → dig map → code',
  title = 'Facial recognition',
  clue = 'The treasure map is locked behind facial recognition. Take a selfie with me — Moose — then submit it to unlock the dig map.',
  clue_b = 'Out the back door, then turn to the side where the sun goes down. Count three big steps from the fence, and dig where the dirt looks too fresh.',
  hints = '[
    "Find Moose and get both of you in the frame.",
    "Use the front camera, or pick a photo you already took with Moose.",
    "Any clear selfie with Moose works — tap Submit to unlock the map."
  ]'::jsonb,
  hints_b = '[
    "Out the back door, turn toward where the sun sets.",
    "It’s the left side of the house, in the backyard, near the fence.",
    "Dig in the backyard on the left side of the house, three big steps from the fence."
  ]'::jsonb,
  beat = '',
  config = jsonb_build_object(
    'placeholder', true,
    'treasure', jsonb_build_object(
      'mapUrl', '/hunt/stand-in/yard-map.svg'
    ),
    'tagReveal', 'Face match confirmed. (Sort of.) Here is where I buried the ball.',
    'handoff', 'You found it! The code is on the ball. Please wash your hands. And maybe the ball.'
  )
from public.hunts h
where s.hunt_id = h.id
  and h.slug = 'bone-heist'
  and s.n = 7
  and s.type = 'treasure';
