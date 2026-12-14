-- Bone Heist: real music-room jigsaw (no spot-the-difference) + piano suit lock before the mic riddle.
-- Step 4 jig advances to step 5. Piano NFC opens phase "lock"; correct 4-digit code opens "play".

-- Phone payload: never send piano.lockCode to clients.
create or replace function public._hunt_phone_payload(p_session_id uuid, p_player_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype;
  h public.hunts%rowtype;
  me public.hunt_session_players%rowtype;
  entry public.leaderboard_entries%rowtype;
  coasters integer;
begin
  select * into s from public.hunt_sessions where id = p_session_id;
  select * into h from public.hunts where id = s.hunt_id;
  if p_player_id is not null then
    select * into me from public.hunt_session_players where id = p_player_id and session_id = s.id;
  end if;
  select * into entry from public.leaderboard_entries where session_id = s.id;
  if entry.id is not null then
    select c.count into coasters from public.coaster_claims c
    where c.entry_id = entry.id and c.status <> 'cancelled'
    order by c.created_at desc limit 1;
  end if;

  return jsonb_build_object(
    'serverNow', now(),
    'session', jsonb_build_object(
      'id', s.id,
      'status', s.status,
      'step', s.step,
      'phase', s.phase,
      'hintLevel', s.hint_level,
      'hintsUsed', s.hints_used,
      'startedAt', s.started_at,
      'stoppedAt', s.stopped_at,
      'pausedAt', s.paused_at,
      'pausedTotalSeconds', extract(epoch from s.paused_total),
      'stepCount', (select count(*) from public.hunt_steps where hunt_id = s.hunt_id)
    ),
    'hunt', jsonb_build_object('no', h.no, 'slug', h.slug, 'title', h.title, 'content', h.content),
    'steps', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'n', st.n,
        'type', st.type,
        'short', st.short,
        'kind', st.kind,
        'title', st.title,
        'clue', st.clue,
        'clueB', case
          when st.n < s.step or s.status = 'finished' or coalesce(s.phase, '') in ('b', 'dug') then st.clue_b
        end,
        'hints', st.hints,
        'diffHints', st.diff_hints,
        'playHints', st.play_hints,
        'hintsB', st.hints_b,
        'beat', st.beat,
        'config', case
          when st.type = 'piano' then st.config #- '{piano,lockCode}'
          else st.config
        end,
        'tag', (
          select t.label from public.hunt_tags t
          where t.hunt_id = st.hunt_id and t.step_n = st.n
          order by t.phase nulls first limit 1
        )
      ) order by st.n), '[]'::jsonb)
      from public.hunt_steps st
      where st.hunt_id = s.hunt_id and st.n <= s.step
    ),
    'players', (
      select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'color', p.color) order by p.joined_at), '[]'::jsonb)
      from public.hunt_session_players p
      where p.session_id = s.id
    ),
    'me', case when me.id is null then null
      else jsonb_build_object('id', me.id, 'name', me.name, 'color', me.color) end,
    'result', case when entry.id is null then null
      else jsonb_build_object('teamName', entry.team_name, 'seconds', entry.seconds, 'coasters', coasters)
        || public._hunt_rank(entry.id) end
  );
end;
$$;

-- Piano NFC opens the suit lock, not the mic riddle.
create or replace function public.hunt_checkin(p_device_token text, p_tag_id text default null, p_letters text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me public.hunt_session_players%rowtype;
  s public.hunt_sessions%rowtype;
  t public.hunt_tags%rowtype;
  prior public.hunt_checkins%rowtype;
  step_type text;
  by_name text;
begin
  select * into me from public.hunt_session_players where device_token = coalesce(p_device_token, '');
  if me.id is null then
    return jsonb_build_object('result', 'nojoin');
  end if;
  select * into s from public.hunt_sessions where id = me.session_id for update;
  if s.status = 'lobby' then
    return jsonb_build_object('result', 'not_started');
  end if;
  if s.status in ('finished', 'ended') then
    return jsonb_build_object('result', 'expired');
  end if;

  if nullif(p_tag_id, '') is not null then
    select * into t from public.hunt_tags where id = lower(btrim(p_tag_id));
  elsif nullif(p_letters, '') is not null then
    select * into t from public.hunt_tags where letters4 = upper(btrim(p_letters));
  end if;
  if t.id is null then
    return jsonb_build_object('result', 'unknown', 'step', s.step);
  end if;
  if t.hunt_id <> s.hunt_id or t.step_n is null then
    return jsonb_build_object('result', 'wrong', 'label', t.label, 'step', s.step);
  end if;

  select * into prior from public.hunt_checkins where session_id = s.id and tag_id = t.id;
  if prior.session_id is not null or t.step_n < s.step then
    select name into by_name from public.hunt_session_players where id = prior.player_id;
    return jsonb_build_object(
      'result', 'dupe', 'label', t.label, 'step', s.step, 'byName', by_name,
      'agoSeconds', case when prior.at is null then null else floor(extract(epoch from now() - prior.at))::integer end,
      'byMe', prior.player_id = me.id
    );
  end if;
  if t.step_n > s.step or t.phase is distinct from s.phase then
    return jsonb_build_object('result', 'early', 'label', t.label, 'step', s.step);
  end if;

  insert into public.hunt_checkins (session_id, tag_id, player_id, step_n) values (s.id, t.id, me.id, t.step_n);
  select type into step_type from public.hunt_steps where hunt_id = s.hunt_id and n = s.step;
  if step_type = 'piano' and s.phase = 'find' then
    perform public._hunt_set_phase(s.id, 'lock', me.id);
  elsif step_type = 'treasure' and s.phase = 'a' then
    perform public._hunt_set_phase(s.id, 'b', me.id);
  else
    perform public._hunt_advance(s.id, me.id, 'checkin');
  end if;

  return jsonb_build_object('result', 'ok', 'label', t.label, 'step', t.step_n, 'phase', t.phase)
    || jsonb_build_object('state', public._hunt_phone_payload(s.id, me.id));
end;
$$;

-- Jigsaw done → next step (no spot-the-difference phase).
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
  elsif step_type = 'treasure' and s.phase = 'b' then
    perform public._hunt_set_phase(s.id, 'dug', me.id);
  else
    return jsonb_build_object('ok', false, 'reason', 'not_a_puzzle', 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  return jsonb_build_object('ok', true, 'state', public._hunt_phone_payload(s.id, me.id));
end;
$$;

-- Suit-ordered 4-digit lock on the piano (after NFC, before the mic riddle).
create or replace function public.hunt_piano_lock(p_device_token text, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me public.hunt_session_players%rowtype;
  s public.hunt_sessions%rowtype;
  st public.hunt_steps%rowtype;
  want text;
  got text := trim(coalesce(p_code, ''));
begin
  select * into me from public.hunt_session_players where device_token = coalesce(p_device_token, '');
  if me.id is null then
    return jsonb_build_object('ok', false, 'reason', 'nojoin');
  end if;
  select * into s from public.hunt_sessions where id = me.session_id for update;
  if s.status not in ('running', 'paused') then
    return jsonb_build_object('ok', false, 'reason', s.status, 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  select * into st from public.hunt_steps where hunt_id = s.hunt_id and n = s.step;
  if st.type is distinct from 'piano' or s.phase is distinct from 'lock' then
    return jsonb_build_object('ok', true, 'stale', true, 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  if got !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'reason', 'bad_code', 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  want := st.config #>> '{piano,lockCode}';
  if want is null or want = '' then
    return jsonb_build_object('ok', false, 'reason', 'no_lock', 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  if got <> want then
    perform public._hunt_log(s.id, s.step, 'code_wrong', 'Piano lock: wrong code', me.id);
    return jsonb_build_object('ok', false, 'reason', 'wrong', 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  perform public._hunt_set_phase(s.id, 'play', me.id);
  return jsonb_build_object('ok', true, 'state', public._hunt_phone_payload(s.id, me.id));
end;
$$;

revoke all on function public.hunt_piano_lock(text, text) from public;
grant execute on function public.hunt_piano_lock(text, text) to anon, authenticated;

-- Live Bone Heist content.
update public.hunt_steps set
  kind = 'Jigsaw → room hunt',
  title = 'Put the room back together',
  clue = 'I tore up a photo of this room. Put it back together, then compare it with the real room. Four things don’t match — each one hides a digit.',
  hints = '["Corners first: look for the green wall and the ceiling fan.", "Match big shapes: the desk, the piano, the blue tower.", "Still stuck? Look for Moose in the sweater — that piece is near the middle."]'::jsonb,
  diff_hints = '[]'::jsonb,
  beat = 'Fine, you put my photo back together. Now look closer — and look at the real room.',
  config = '{
    "log": {"done": "Photo rebuilt · hunt the room"},
    "jigsaw": {
      "photoUrl": "/hunt/stand-in/music-room.png",
      "cols": 4,
      "rows": 3,
      "tray": [7, 2, 10, 0, 5, 11, 3, 8, 1, 9, 4, 6]
    }
  }'::jsonb
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 4;

update public.hunt_steps set
  kind = 'Piano lock + mic',
  title = 'Spell it on the piano',
  clue = 'Four things in the photo don’t match the real room. Find the playing cards they hide, then tap the tag on the piano.',
  hints = '[
    "Compare the photo to the real room — four things don’t match.",
    "Check the elephant picture, the red drawer, the black piano, and the blue cat tower.",
    "Each odd thing hides a playing card. When you have all four digits, tap the tag on the piano."
  ]'::jsonb,
  diff_hints = '[
    "The icons under the boxes are the suit order, left to right.",
    "One digit per suit: the number on the card you found for that suit.",
    "Left to right: spades 9, diamonds 2, clubs 5, hearts 4."
  ]'::jsonb,
  play_hints = '[
    "It’s 5 letters, and only uses A to G.",
    "Police officers wear one. Starts with B.",
    "The word is BADGE. Play B, A, D, G, E."
  ]'::jsonb,
  beat = 'Bravo. That word is my favorite thing. It is not related to dogs. (It is.)',
  config = '{
    "log": {
      "find": "Piano found · open the lock",
      "lock": "Piano lock opened · time to play",
      "done": "Spelled it on the piano"
    },
    "piano": {
      "word": "BADGE",
      "placeholder": true,
      "kind": "Piano + mic",
      "lockCode": "9254",
      "suits": ["spades", "diamonds", "clubs", "hearts"],
      "lockClue": "The cards you found are the combination. Match each digit to its suit.",
      "clue": "Every detective wears one on their chest. Spell it with piano notes: each key’s letter is a letter of the word."
    }
  }'::jsonb
where hunt_id = (select id from public.hunts where slug = 'bone-heist') and n = 5;

-- Mid-run sessions stuck on the old spot-the-difference phase.
update public.hunt_sessions s
set step = 5, phase = 'find', hint_level = 0
from public.hunts h
where s.hunt_id = h.id and h.slug = 'bone-heist' and s.step = 4 and s.phase = 'diff';
