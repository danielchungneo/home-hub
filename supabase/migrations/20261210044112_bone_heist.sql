-- The Great Bone Heist: house hunts v2.
-- Replaces the first house-puzzle schema (digit rewards, join codes, builder templates) with
-- hunt_id-keyed tables, server-authoritative timing and a final code no client can read.
--
-- Who writes what:
--   kiosk (authenticated household device): hunt_create_lobby, hunt_begin, hunt_pause, hunt_resume,
--     hunt_end, hunt_next_hint, hunt_submit_code, hunt_save_result. Reads tables through RLS.
--   phones (anon key + per-phone device token, via the chung-smart-home /api/hunt/* routes):
--     hunt_phone_state, hunt_join, hunt_checkin, hunt_puzzle_solved, hunt_phone_hint.
-- Phones never read tables directly; they get a broadcast ping on topic 'hunt:<session id>' and refetch.

drop function if exists public.start_hunt_session(uuid, integer);
drop function if exists public.abandon_hunt_session(uuid);
drop function if exists public.use_hunt_hint(uuid);
drop function if exists public.hunt_join_code();
drop table if exists
  public.hunt_session_players,
  public.hunt_sessions,
  public.hunt_steps,
  public.hunt_tags,
  public.hunts,
  public.hunt_step_templates
  cascade;

-- ---------------------------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------------------------

create table public.hunts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  no integer not null check (no > 0),
  title text not null,
  blurb text not null default '',
  status text not null default 'draft' check (status in ('draft', 'ready', 'archived')),
  -- Config-driven copy and flags: intro, heroBlurb, minutes, coasters (bool), coasterCaption.
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index hunts_household_idx on public.hunts (household_id, no);

-- The final code lives apart from hunts so no select policy, view or `select *` can leak it.
create table public.hunt_secrets (
  hunt_id uuid primary key references public.hunts (id) on delete cascade,
  final_code text not null check (final_code ~ '^[0-9]{5}$')
);

create table public.hunt_steps (
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  n integer not null check (n between 1 and 20),
  type text not null check (type in ('riddle', 'slide', 'jigsaw', 'piano', 'collar', 'treasure')),
  short text not null,
  kind text not null,
  title text not null,
  clue text not null default '',
  clue_b text,
  hints jsonb not null default '[]'::jsonb,
  diff_hints jsonb not null default '[]'::jsonb,
  play_hints jsonb not null default '[]'::jsonb,
  hints_b jsonb not null default '[]'::jsonb,
  beat text not null default '',
  config jsonb not null default '{}'::jsonb,
  primary key (hunt_id, n),
  constraint hunt_steps_piano_word check (
    type <> 'piano' or coalesce(config #>> '{piano,word}', '') ~ '^[A-G]+$'
  )
);

create table public.hunt_tags (
  id text primary key check (id ~ '^[a-z0-9]{10,40}$'),
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  step_n integer,
  phase text,
  label text not null,
  letters4 text not null unique check (letters4 ~ '^[A-Z]{4}$'),
  foreign key (hunt_id, step_n) references public.hunt_steps (hunt_id, n) on delete cascade
);

create index hunt_tags_hunt_idx on public.hunt_tags (hunt_id, step_n);

create table public.hunt_sessions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  join_token text not null unique,
  status text not null default 'lobby'
    check (status in ('lobby', 'running', 'paused', 'finished', 'ended')),
  started_at timestamptz,
  stopped_at timestamptz,
  paused_at timestamptz,
  paused_total interval not null default interval '0',
  step integer not null default 1,
  phase text,
  hint_level integer not null default 0 check (hint_level >= 0),
  hints_used integer not null default 0 check (hints_used >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index hunt_sessions_hunt_idx on public.hunt_sessions (hunt_id);
create unique index hunt_sessions_one_live_idx on public.hunt_sessions (household_id)
  where status in ('lobby', 'running', 'paused');

create table public.hunt_session_players (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.hunt_sessions (id) on delete cascade,
  name varchar(20) not null check (char_length(btrim(name)) between 1 and 20),
  color text not null check (color in (
    'moss', 'clay', 'honey', 'fjord', 'plum', 'pine', 'berry', 'sand', 'ocean', 'rose', 'slate'
  )),
  device_token text not null unique,
  joined_at timestamptz not null default timezone('utc', now())
);

create index hunt_session_players_session_idx on public.hunt_session_players (session_id, joined_at);

-- One row per (session, tag): makes check-ins idempotent and answers "who found it, when".
create table public.hunt_checkins (
  session_id uuid not null references public.hunt_sessions (id) on delete cascade,
  tag_id text not null references public.hunt_tags (id) on delete cascade,
  player_id uuid references public.hunt_session_players (id) on delete set null,
  step_n integer not null,
  at timestamptz not null default timezone('utc', now()),
  primary key (session_id, tag_id)
);

create table public.hunt_events (
  id bigserial primary key,
  session_id uuid not null references public.hunt_sessions (id) on delete cascade,
  step_n integer,
  kind text not null
    check (kind in ('checkin', 'phase', 'puzzle_solved', 'hint', 'code_wrong', 'code_ok', 'pause', 'resume', 'end')),
  text text not null,
  player_id uuid references public.hunt_session_players (id) on delete set null,
  at timestamptz not null default timezone('utc', now())
);

create index hunt_events_session_idx on public.hunt_events (session_id, at desc);

create table public.leaderboard_entries (
  id uuid primary key default gen_random_uuid(),
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  session_id uuid not null unique references public.hunt_sessions (id) on delete cascade,
  team_name varchar(20) not null check (char_length(btrim(team_name)) between 1 and 20),
  seconds integer not null check (seconds >= 0),
  finished_at timestamptz not null
);

create index leaderboard_entries_rank_idx on public.leaderboard_entries (hunt_id, seconds, finished_at);

create table public.coaster_claims (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.leaderboard_entries (id) on delete cascade,
  team_name varchar(20) not null,
  count integer not null check (count between 1 and 8),
  status text not null default 'queued' check (status in ('queued', 'engraved', 'cancelled')),
  created_at timestamptz not null default timezone('utc', now())
);

create index coaster_claims_status_idx on public.coaster_claims (status, created_at);

create trigger hunt_sessions_set_updated_at
before update on public.hunt_sessions
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- RLS: the kiosk reads its household's rows. Nobody writes directly; every change is an RPC below.
-- ---------------------------------------------------------------------------------------------

alter table public.hunts enable row level security;
alter table public.hunt_secrets enable row level security;
alter table public.hunt_steps enable row level security;
alter table public.hunt_tags enable row level security;
alter table public.hunt_sessions enable row level security;
alter table public.hunt_session_players enable row level security;
alter table public.hunt_checkins enable row level security;
alter table public.hunt_events enable row level security;
alter table public.leaderboard_entries enable row level security;
alter table public.coaster_claims enable row level security;

revoke all on public.hunt_secrets from anon, authenticated;

create policy hunts_select on public.hunts
for select to authenticated using (household_id = public.current_household_id());

create policy hunt_steps_select on public.hunt_steps
for select to authenticated using (
  exists (select 1 from public.hunts h where h.id = hunt_id and h.household_id = public.current_household_id())
);

create policy hunt_tags_select on public.hunt_tags
for select to authenticated using (
  exists (select 1 from public.hunts h where h.id = hunt_id and h.household_id = public.current_household_id())
);

create policy hunt_sessions_select on public.hunt_sessions
for select to authenticated using (household_id = public.current_household_id());

create policy hunt_session_players_select on public.hunt_session_players
for select to authenticated using (
  exists (
    select 1 from public.hunt_sessions s
    where s.id = session_id and s.household_id = public.current_household_id()
  )
);

create policy hunt_checkins_select on public.hunt_checkins
for select to authenticated using (
  exists (
    select 1 from public.hunt_sessions s
    where s.id = session_id and s.household_id = public.current_household_id()
  )
);

create policy hunt_events_select on public.hunt_events
for select to authenticated using (
  exists (
    select 1 from public.hunt_sessions s
    where s.id = session_id and s.household_id = public.current_household_id()
  )
);

create policy leaderboard_entries_select on public.leaderboard_entries
for select to authenticated using (
  exists (select 1 from public.hunts h where h.id = hunt_id and h.household_id = public.current_household_id())
);

create policy coaster_claims_select on public.coaster_claims
for select to authenticated using (
  exists (
    select 1 from public.leaderboard_entries e
    join public.hunts h on h.id = e.hunt_id
    where e.id = entry_id and h.household_id = public.current_household_id()
  )
);

alter publication supabase_realtime add table public.hunt_sessions;
alter publication supabase_realtime add table public.hunt_session_players;
alter publication supabase_realtime add table public.hunt_events;
alter publication supabase_realtime add table public.leaderboard_entries;

-- Phones listen on a public broadcast topic per session and refetch through hunt_phone_state.
create or replace function public.hunt_broadcast()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  row_json jsonb := coalesce(to_jsonb(new), to_jsonb(old));
  sid text := row_json ->> (case when tg_table_name = 'hunt_sessions' then 'id' else 'session_id' end);
begin
  if sid is null then
    return null;
  end if;
  begin
    perform realtime.send(jsonb_build_object('table', tg_table_name), 'changed', 'hunt:' || sid, false);
  exception when others then
    -- A missed ping only delays phones until their next poll; never fail the game write.
    null;
  end;
  return null;
end;
$$;

revoke all on function public.hunt_broadcast() from public, anon, authenticated;

create trigger hunt_sessions_broadcast
after insert or update or delete on public.hunt_sessions
for each row execute function public.hunt_broadcast();

create trigger hunt_session_players_broadcast
after insert or update or delete on public.hunt_session_players
for each row execute function public.hunt_broadcast();

create trigger leaderboard_entries_broadcast
after insert or update on public.leaderboard_entries
for each row execute function public.hunt_broadcast();

-- ---------------------------------------------------------------------------------------------
-- Internal helpers (not callable by clients)
-- ---------------------------------------------------------------------------------------------

create or replace function public.server_now()
returns timestamptz
language sql
stable
as $$ select now() $$;

revoke all on function public.server_now() from public;
grant execute on function public.server_now() to anon, authenticated;

create or replace function public.hunt_initial_phase(p_type text)
returns text
language sql
immutable
as $$
  select case p_type when 'jigsaw' then 'jig' when 'piano' then 'find' when 'treasure' then 'a' else null end
$$;

create or replace function public.hunt_elapsed_seconds(s public.hunt_sessions)
returns integer
language sql
stable
as $$
  select case
    when s.started_at is null then 0
    else greatest(0, floor(extract(epoch from (
      coalesce(s.stopped_at, s.paused_at, now()) - s.started_at - s.paused_total
    ))))::integer
  end
$$;

create or replace function public._hunt_log(
  p_session_id uuid, p_step integer, p_kind text, p_text text, p_player_id uuid default null
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.hunt_events (session_id, step_n, kind, text, player_id)
  values (p_session_id, p_step, p_kind, p_text, p_player_id)
$$;

-- Case-log line for a step milestone: hunt_steps.config.log.<key>, falling back to the step title.
create or replace function public._hunt_log_text(p_hunt_id uuid, p_step integer, p_key text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(st.config #>> array['log', p_key], st.title)
  from public.hunt_steps st
  where st.hunt_id = p_hunt_id and st.n = p_step
$$;

-- Finish the current step: log it and move to the next step (or stay on the last one).
create or replace function public._hunt_advance(p_session_id uuid, p_player_id uuid, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype;
  next_type text;
begin
  select * into s from public.hunt_sessions where id = p_session_id;
  perform public._hunt_log(s.id, s.step, p_kind, public._hunt_log_text(s.hunt_id, s.step, 'done'), p_player_id);

  select type into next_type from public.hunt_steps where hunt_id = s.hunt_id and n = s.step + 1;
  if next_type is null then
    return;
  end if;
  update public.hunt_sessions
  set step = s.step + 1, phase = public.hunt_initial_phase(next_type), hint_level = 0
  where id = s.id;
end;
$$;

create or replace function public._hunt_set_phase(p_session_id uuid, p_phase text, p_player_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype;
begin
  select * into s from public.hunt_sessions where id = p_session_id;
  perform public._hunt_log(s.id, s.step, 'phase', public._hunt_log_text(s.hunt_id, s.step, s.phase), p_player_id);
  update public.hunt_sessions set phase = p_phase, hint_level = 0 where id = s.id;
end;
$$;

create or replace function public._hunt_bump_hint(p_session_id uuid, p_peek boolean)
returns void
language sql
security definer
set search_path = public
as $$
  update public.hunt_sessions
  set hint_level = hint_level + case when p_peek then 0 else 1 end,
      hints_used = hints_used + 1
  where id = p_session_id
$$;

create or replace function public._hunt_rank(p_entry_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'rank', 1 + (
      select count(*) from public.leaderboard_entries o
      where o.hunt_id = e.hunt_id
        and (o.seconds < e.seconds or (o.seconds = e.seconds and o.finished_at < e.finished_at))
    ),
    'total', (select count(*) from public.leaderboard_entries o where o.hunt_id = e.hunt_id)
  )
  from public.leaderboard_entries e
  where e.id = p_entry_id
$$;

-- Everything a phone may see. Never includes hunt_secrets, other phones' device tokens or tag ids.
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

revoke all on function public.hunt_initial_phase(text) from public, anon, authenticated;
revoke all on function public.hunt_elapsed_seconds(public.hunt_sessions) from public, anon, authenticated;
revoke all on function public._hunt_log(uuid, integer, text, text, uuid) from public, anon, authenticated;
revoke all on function public._hunt_log_text(uuid, integer, text) from public, anon, authenticated;
revoke all on function public._hunt_advance(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public._hunt_set_phase(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public._hunt_bump_hint(uuid, boolean) from public, anon, authenticated;
revoke all on function public._hunt_rank(uuid) from public, anon, authenticated;
revoke all on function public._hunt_phone_payload(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Kiosk RPCs (authenticated, household-scoped)
-- ---------------------------------------------------------------------------------------------

create or replace function public._hunt_kiosk_session(p_session_id uuid)
returns public.hunt_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype;
begin
  select * into s from public.hunt_sessions
  where id = p_session_id and household_id = public.current_household_id()
  for update;
  if s.id is null then
    raise exception 'Hunt session not found' using errcode = 'P0002';
  end if;
  return s;
end;
$$;

revoke all on function public._hunt_kiosk_session(uuid) from public, anon, authenticated;

create or replace function public.hunt_create_lobby(p_hunt_id uuid)
returns public.hunt_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  h public.hunts%rowtype;
  first_type text;
  s public.hunt_sessions%rowtype;
begin
  select * into h from public.hunts where id = p_hunt_id and household_id = public.current_household_id();
  if h.id is null then
    raise exception 'Hunt not found' using errcode = 'P0002';
  end if;
  if h.status <> 'ready' then
    raise exception 'That hunt is not ready yet';
  end if;
  select type into first_type from public.hunt_steps where hunt_id = h.id and n = 1;
  if first_type is null then
    raise exception 'That hunt has no steps yet';
  end if;

  update public.hunt_sessions
  set status = 'ended', stopped_at = coalesce(stopped_at, now())
  where household_id = h.household_id and status in ('lobby', 'running', 'paused');

  insert into public.hunt_sessions (household_id, hunt_id, join_token, step, phase)
  values (
    h.household_id, h.id,
    replace(gen_random_uuid()::text, '-', '') || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
    1, public.hunt_initial_phase(first_type)
  )
  returning * into s;
  return s;
end;
$$;

create or replace function public.hunt_begin(p_session_id uuid)
returns public.hunt_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype := public._hunt_kiosk_session(p_session_id);
begin
  if s.status <> 'lobby' then
    return s;
  end if;
  if not exists (select 1 from public.hunt_session_players where session_id = s.id) then
    raise exception 'At least one phone needs to join first.';
  end if;
  update public.hunt_sessions set status = 'running', started_at = now() where id = s.id returning * into s;
  return s;
end;
$$;

create or replace function public.hunt_pause(p_session_id uuid)
returns public.hunt_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype := public._hunt_kiosk_session(p_session_id);
begin
  if s.status <> 'running' then
    return s;
  end if;
  update public.hunt_sessions set status = 'paused', paused_at = now() where id = s.id returning * into s;
  perform public._hunt_log(s.id, s.step, 'pause', 'Paused');
  return s;
end;
$$;

create or replace function public.hunt_resume(p_session_id uuid)
returns public.hunt_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype := public._hunt_kiosk_session(p_session_id);
begin
  if s.status <> 'paused' then
    return s;
  end if;
  update public.hunt_sessions
  set status = 'running', paused_total = paused_total + (now() - paused_at), paused_at = null
  where id = s.id
  returning * into s;
  perform public._hunt_log(s.id, s.step, 'resume', 'Back on the case');
  return s;
end;
$$;

create or replace function public.hunt_end(p_session_id uuid)
returns public.hunt_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype := public._hunt_kiosk_session(p_session_id);
begin
  if s.status in ('ended', 'finished') then
    return s;
  end if;
  update public.hunt_sessions set status = 'ended', stopped_at = now() where id = s.id returning * into s;
  perform public._hunt_log(s.id, s.step, 'end', 'Hunt ended');
  return s;
end;
$$;

create or replace function public.hunt_next_hint(p_session_id uuid, p_step integer, p_phase text default null)
returns public.hunt_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype := public._hunt_kiosk_session(p_session_id);
begin
  -- A tap aimed at a step the team already left is dropped, not applied to the new step.
  if s.status = 'running' and s.step = p_step and s.phase is not distinct from p_phase then
    perform public._hunt_bump_hint(s.id, false);
    select * into s from public.hunt_sessions where id = s.id;
  end if;
  return s;
end;
$$;

-- The stop time is the moment Enter was pressed. An offline kiosk sends its own Enter time
-- (adjusted by its last known server offset); anything outside started_at..now is replaced by now.
create or replace function public.hunt_submit_code(p_session_id uuid, p_code text, p_entered_at timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype := public._hunt_kiosk_session(p_session_id);
  steps integer;
  code text;
  entered timestamptz;
begin
  select final_code into code from public.hunt_secrets where hunt_id = s.hunt_id;

  if s.status = 'finished' then
    return jsonb_build_object('ok', coalesce(p_code, '') = code, 'stoppedAt', s.stopped_at,
      'seconds', public.hunt_elapsed_seconds(s), 'reason', case when coalesce(p_code, '') = code then null else 'finished' end);
  end if;
  if s.status not in ('running', 'paused') then
    return jsonb_build_object('ok', false, 'reason', 'not_running');
  end if;

  select count(*) into steps from public.hunt_steps where hunt_id = s.hunt_id;
  if s.step < steps then
    return jsonb_build_object('ok', false, 'reason', 'locked', 'step', s.step);
  end if;

  if code is null or coalesce(p_code, '') <> code then
    perform public._hunt_log(s.id, s.step, 'code_wrong', 'Wrong code tried');
    return jsonb_build_object('ok', false, 'reason', 'wrong');
  end if;

  entered := case
    when p_entered_at is not null and p_entered_at >= s.started_at and p_entered_at <= now() then p_entered_at
    else now()
  end;

  update public.hunt_sessions
  set status = 'finished',
      stopped_at = entered,
      paused_total = paused_total + case
        when paused_at is not null and entered > paused_at then entered - paused_at
        else interval '0'
      end,
      paused_at = null
  where id = s.id
  returning * into s;

  perform public._hunt_log(s.id, s.step, 'code_ok', public._hunt_log_text(s.hunt_id, s.step, 'done'));
  return jsonb_build_object('ok', true, 'stoppedAt', s.stopped_at, 'seconds', public.hunt_elapsed_seconds(s));
end;
$$;

create or replace function public.hunt_save_result(p_session_id uuid, p_team_name text, p_coasters integer default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype := public._hunt_kiosk_session(p_session_id);
  h public.hunts%rowtype;
  team text := btrim(regexp_replace(coalesce(p_team_name, ''), '\s+', ' ', 'g'));
  entry public.leaderboard_entries%rowtype;
begin
  if s.status <> 'finished' then
    raise exception 'Only a finished hunt can go on the leaderboard';
  end if;
  if char_length(team) < 1 then
    raise exception 'Add a team name. It goes on the leaderboard and on your coasters.';
  end if;
  if char_length(team) > 20 then
    raise exception 'That’s the 20-character limit, so the name fits on the leaderboard.';
  end if;
  select * into h from public.hunts where id = s.hunt_id;

  insert into public.leaderboard_entries (hunt_id, session_id, team_name, seconds, finished_at)
  values (s.hunt_id, s.id, team, public.hunt_elapsed_seconds(s), s.stopped_at)
  on conflict (session_id) do update set team_name = excluded.team_name
  returning * into entry;

  update public.coaster_claims set status = 'cancelled' where entry_id = entry.id and status = 'queued';
  if coalesce((h.content ->> 'coasters')::boolean, true) and p_coasters between 1 and 8 then
    insert into public.coaster_claims (entry_id, team_name, count) values (entry.id, team, p_coasters);
  end if;

  return jsonb_build_object('entryId', entry.id, 'teamName', entry.team_name, 'seconds', entry.seconds)
    || public._hunt_rank(entry.id);
end;
$$;

revoke all on function public.hunt_create_lobby(uuid) from public, anon;
revoke all on function public.hunt_begin(uuid) from public, anon;
revoke all on function public.hunt_pause(uuid) from public, anon;
revoke all on function public.hunt_resume(uuid) from public, anon;
revoke all on function public.hunt_end(uuid) from public, anon;
revoke all on function public.hunt_next_hint(uuid, integer, text) from public, anon;
revoke all on function public.hunt_submit_code(uuid, text, timestamptz) from public, anon;
revoke all on function public.hunt_save_result(uuid, text, integer) from public, anon;
grant execute on function public.hunt_create_lobby(uuid) to authenticated;
grant execute on function public.hunt_begin(uuid) to authenticated;
grant execute on function public.hunt_pause(uuid) to authenticated;
grant execute on function public.hunt_resume(uuid) to authenticated;
grant execute on function public.hunt_end(uuid) to authenticated;
grant execute on function public.hunt_next_hint(uuid, integer, text) to authenticated;
grant execute on function public.hunt_submit_code(uuid, text, timestamptz) to authenticated;
grant execute on function public.hunt_save_result(uuid, text, integer) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Phone RPCs (anon key; the device token is the credential)
-- ---------------------------------------------------------------------------------------------

create or replace function public.hunt_phone_state(p_join_token text default null, p_device_token text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  me public.hunt_session_players%rowtype;
  s public.hunt_sessions%rowtype;
begin
  if nullif(p_device_token, '') is not null then
    select * into me from public.hunt_session_players where device_token = p_device_token;
  end if;
  if nullif(p_join_token, '') is not null then
    select * into s from public.hunt_sessions where join_token = p_join_token;
    if s.id is null then
      return jsonb_build_object('error', 'expired');
    end if;
    -- A phone from an older hunt scanning a new code has to join the new session.
    if me.id is not null and me.session_id <> s.id then
      me := null;
    end if;
  elsif me.id is not null then
    select * into s from public.hunt_sessions where id = me.session_id;
  else
    return jsonb_build_object('error', 'nojoin');
  end if;
  return public._hunt_phone_payload(s.id, me.id);
end;
$$;

create or replace function public.hunt_join(p_join_token text, p_name text, p_color text, p_device_token text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  s public.hunt_sessions%rowtype;
  me public.hunt_session_players%rowtype;
  clean text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  select * into s from public.hunt_sessions where join_token = p_join_token;
  if s.id is null or s.status in ('finished', 'ended') then
    return jsonb_build_object('error', 'expired');
  end if;
  if char_length(clean) < 1 then
    return jsonb_build_object('error', 'name');
  end if;
  clean := left(clean, 20);

  if nullif(p_device_token, '') is not null then
    update public.hunt_session_players set name = clean, color = p_color
    where device_token = p_device_token and session_id = s.id
    returning * into me;
  end if;
  if me.id is null then
    insert into public.hunt_session_players (session_id, name, color, device_token)
    values (s.id, clean, p_color, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
    returning * into me;
  end if;
  return public._hunt_phone_payload(s.id, me.id) || jsonb_build_object('deviceToken', me.device_token);
end;
$$;

-- Tags are generic: the server decides whether this tag answers the session's current step/phase.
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

-- A phone-side puzzle is done (slide, jigsaw, spot the difference, piano word, "We dug up the bone!").
-- Replays of a solve the team already moved past are acknowledged and ignored.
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

create or replace function public.hunt_phone_hint(p_device_token text, p_step integer, p_phase text default null, p_peek boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  me public.hunt_session_players%rowtype;
  s public.hunt_sessions%rowtype;
begin
  select * into me from public.hunt_session_players where device_token = coalesce(p_device_token, '');
  if me.id is null then
    return jsonb_build_object('ok', false, 'reason', 'nojoin');
  end if;
  select * into s from public.hunt_sessions where id = me.session_id for update;
  if s.status = 'running' and s.step = p_step and s.phase is not distinct from p_phase then
    perform public._hunt_bump_hint(s.id, p_peek);
    return jsonb_build_object('ok', true, 'state', public._hunt_phone_payload(s.id, me.id));
  end if;
  return jsonb_build_object('ok', false, 'stale', true, 'state', public._hunt_phone_payload(s.id, me.id));
end;
$$;

revoke all on function public.hunt_phone_state(text, text) from public;
revoke all on function public.hunt_join(text, text, text, text) from public;
revoke all on function public.hunt_checkin(text, text, text) from public;
revoke all on function public.hunt_puzzle_solved(text, integer, text) from public;
revoke all on function public.hunt_phone_hint(text, integer, text, boolean) from public;
grant execute on function public.hunt_phone_state(text, text) to anon, authenticated;
grant execute on function public.hunt_join(text, text, text, text) to anon, authenticated;
grant execute on function public.hunt_checkin(text, text, text) to anon, authenticated;
grant execute on function public.hunt_puzzle_solved(text, integer, text) to anon, authenticated;
grant execute on function public.hunt_phone_hint(text, integer, text, boolean) to anon, authenticated;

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

-- ---------------------------------------------------------------------------------------------
-- Hunt #1: The Great Bone Heist. All riddles, hints, beats, the piano word, photos, tag letters
-- and the final code are placeholders; swapping them in is a data change (see docs/house-puzzle.md).
-- ---------------------------------------------------------------------------------------------

do $$
declare
  hh uuid;
  heist uuid;
begin
  select id into hh from public.households order by created_at limit 1;
  if hh is null then
    return;
  end if;

  insert into public.hunts (household_id, slug, no, title, blurb, status, content)
  values (
    hh, 'bone-heist', 1, 'The Great Bone Heist',
    'Moose stole the Golden Bone. Seven steps, one buried treasure, about 35 minutes.',
    'ready',
    jsonb_build_object(
      'heroBlurb', 'Moose stole the Golden Bone. He’s a good boy but a terrible criminal, so he left a trail of clues. Seven steps, one buried treasure, about 35 minutes.',
      'intro', 'I took the Golden Bone. I regret nothing. I left seven clues because I am a gentleman. Follow them all the way to my buried treasure, then bring my secret code back to the hub. The clock is ticking.',
      'minutes', 35,
      'coasters', true,
      'coasterCaption', 'BONE HEIST'
    )
  )
  returning id into heist;

  insert into public.hunt_secrets (hunt_id, final_code) values (heist, '47372');

  insert into public.hunt_steps (hunt_id, n, type, short, kind, title, clue, clue_b, hints, diff_hints, play_hints, hints_b, beat, config) values
  (heist, 1, 'riddle', 'Food bowl', 'Riddle → tag', 'Where dinner waits',
   'I eat here twice a day, but I never do the dishes. Flip over the place my dinner waits.', null,
   '["It’s in the kitchen, down near the floor.", "It’s where my dinner waits, and you have to turn it over.", "Look under Moose’s food bowl and tap the tag on the bottom."]',
   '[]', '[]', '[]',
   'Okay, yes, I was at my bowl. I also locked my next clue in a crate puzzle. Crime is hungry work.',
   '{"placeholder": true, "log": {"done": "Food bowl found"}}'),
  (heist, 2, 'slide', 'Crate', 'Sliding block puzzle', 'Slide the scroll out',
   'My next clue is rolled up in a scroll at the top of my toy crate. Slide the blocks until the scroll can drop out of the gap at the bottom.', null,
   '["The scroll only fits through the gap in the middle of the bottom edge. Clear that middle column first.", "The outlined block is the one to move next.", "The outline and arrow show the exact next move."]',
   '[]', '[]', '[]',
   'Fine, you got my scroll. Read it carefully.',
   '{"log": {"done": "Scroll freed from the crate"}, "slide": {"w": 5, "h": 6, "exit": 2, "pieces": [
     {"t": "scroll", "x": 2, "y": 0}, {"t": "red", "x": 2, "y": 4}, {"t": "red", "x": 3, "y": 2},
     {"t": "Lr", "x": 0, "y": 3}, {"t": "Ll", "x": 0, "y": 1}, {"t": "g2v", "x": 4, "y": 0},
     {"t": "g2v", "x": 3, "y": 0}, {"t": "g2h", "x": 0, "y": 0}, {"t": "g1", "x": 4, "y": 4},
     {"t": "g1", "x": 2, "y": 3}, {"t": "g1", "x": 1, "y": 4}]}}'),
  (heist, 3, 'riddle', 'Office', 'Riddle → tag', 'Up where the work gets done',
   'Climb the stairs to the room where the work gets done. A black-and-white friend hangs on the wall, munching bamboo all day. Tap behind them.', null,
   '["It’s on the second floor.", "It’s a room with a desk, and a black-and-white picture on the wall.", "Go up to Daniel’s office and tap the tag on the panda picture."]',
   '[]', '[]', '[]',
   'The panda saw everything. Unfortunately, the panda is a picture.',
   '{"placeholder": true, "log": {"done": "Panda picture found"}}'),
  (heist, 4, 'jigsaw', 'Photo', 'Jigsaw → room hunt', 'Put the room back together',
   'I tore up a photo of this room. Put it back together, then compare it with the real room. Four things don’t match — each one hides a digit.', null,
   '["Corners first: look for the green wall and the ceiling fan.", "Match big shapes: the desk, the piano, the blue tower.", "Still stuck? Look for Moose in the sweater — that piece is near the middle."]',
   '[]', '[]', '[]',
   'Fine, you put my photo back together. Now look closer — and look at the real room.',
   '{"log": {"done": "Photo rebuilt · hunt the room"},
     "jigsaw": {"photoUrl": "/hunt/stand-in/music-room.png", "cols": 4, "rows": 3, "tray": [7, 2, 10, 0, 5, 11, 3, 8, 1, 9, 4, 6]}}'),
  (heist, 5, 'piano', 'Piano', 'Piano lock + mic', 'Spell it on the piano',
   'Four things in the photo don’t match the real room. Find the playing cards they hide, then tap the tag on the piano.', null,
   '["Compare the photo to the real room — four things don’t match.", "Check the elephant picture, the red drawer, the black piano, and the blue cat tower.", "Each odd thing hides a playing card. When you have all four digits, tap the tag on the piano."]',
   '["The icons under the boxes are the suit order, left to right.", "One digit per suit: the number on the card you found for that suit.", "Left to right: spades 9, diamonds 2, clubs 5, hearts 4."]',
   '["It’s 5 letters, and only uses A to G.", "Police officers wear one. Starts with B.", "The word is BADGE. Play B, A, D, G, E."]',
   '[]',
   'Bravo. That word is my favorite thing. It is not related to dogs. (It is.)',
   '{"log": {"find": "Piano found · open the lock", "lock": "Piano lock opened · time to play", "done": "Spelled it on the piano"},
     "piano": {"word": "BADGE", "placeholder": true, "kind": "Piano + mic", "lockCode": "9254",
       "suits": ["spades", "diamonds", "clubs", "hearts"],
       "lockClue": "The cards you found are the combination. Match each digit to its suit.",
       "clue": "Every detective wears one on their chest. Spell it with piano notes: each key’s letter is a letter of the word."}}'),
  (heist, 6, 'collar', 'Moose', 'Moving tag', 'Catch Moose',
   'I keep my last secret somewhere I can never lose it. Come find me, if you can.', null,
   '["Moose was last seen near something soft.", "He wears his secret, and he can never take it off.", "Find Moose and tap the tag on his collar."]',
   '[]', '[]', '[]',
   'You caught me. Fine. But my treasure is buried, and I only speak in riddles now.',
   '{"placeholder": true, "log": {"done": "Moose caught!"}}'),
  (heist, 7, 'treasure', 'Treasure', 'Double riddle → dig → code', 'Moose’s buried treasure',
   'I go out to sniff the grass but I never use the handle. Find the door I scratch, and tap its tag.',
   'Out the door, then turn to the side where the sun goes down. Count three big steps from the fence, and dig where the dirt looks too fresh.',
   '["The riddle is about a door I use to get outside.", "I scratch it every morning when I want to go out.", "Go to the back door and tap the tag on it."]',
   '[]', '[]',
   '["Out the back door, turn toward where the sun sets.", "It’s the left side of the house, in the backyard, near the fence.", "Dig in the backyard on the left side of the house, three big steps from the fence."]',
   '',
   '{"placeholder": true,
     "log": {"a": "Back door found · riddle 2 of 2", "b": "Treasure dug up! Bring the code to the hub", "done": "Moose’s code accepted · clock stopped"},
     "tagReveal": "You found my door. I scratch it every morning. Here’s where I dug.",
     "handoff": "Fine. You found my treasure. The code is on the bone. Please wash your hands. And the bone."}');

  -- Tag URLs: https://chung-smart-home.vercel.app/api/hunt/tag?t=<id>
  insert into public.hunt_tags (id, hunt_id, step_n, phase, label, letters4) values
  ('rkj2szs96bavn3', heist, 1, null, 'Food bowl', 'NKQA'),
  ('zn2th9g6hnm3fn', heist, 3, null, 'Panda picture', 'YXFL'),
  ('fpqjpqaqi9tb5r', heist, 5, 'find', 'Piano', 'FAYK'),
  ('bm6x9sunxpaa4a', heist, 6, null, 'Moose’s collar', 'QDQX'),
  ('aq8hcia6x5yqyf', heist, 7, 'a', 'Back door', 'FVRD'),
  ('amb9bxujqtzi43', heist, null, null, 'bathroom', 'XFHV');

  insert into public.hunts (household_id, slug, no, title, blurb, status)
  values (hh, 'holiday-hunt', 2, 'The Holiday Hunt', 'Coming soon. Daniel is still writing the clues.', 'draft');
end;
$$;
