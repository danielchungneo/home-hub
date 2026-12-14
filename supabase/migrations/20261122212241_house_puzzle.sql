-- House Puzzle: reusable step templates, hunts, NFC tags, and live sessions.
-- Guest phones talk through the hunt-play edge function (join_code token); kiosk uses RLS.

create table public.hunt_step_templates (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  title text not null,
  step_type text not null,
  config jsonb not null default '{}'::jsonb,
  kiosk_clue text not null default '',
  phone_prompt text not null default '',
  hints text[] not null default '{}'::text[],
  digit_reward text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint hunt_step_templates_digit_check
    check (digit_reward is null or digit_reward ~ '^[0-9]$')
);

create index hunt_step_templates_household_id_idx on public.hunt_step_templates (household_id);
create index hunt_step_templates_step_type_idx on public.hunt_step_templates (household_id, step_type);

create table public.hunts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  title text not null,
  intro text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index hunts_household_id_idx on public.hunts (household_id);
create index hunts_status_idx on public.hunts (household_id, status);

create table public.hunt_tags (
  id text primary key,
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  label text not null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint hunt_tags_id_format check (id ~ '^[a-z0-9_-]{2,32}$')
);

create index hunt_tags_household_id_idx on public.hunt_tags (household_id);

create table public.hunt_steps (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  template_id uuid references public.hunt_step_templates (id) on delete set null,
  sort_order integer not null default 0,
  step_type text not null,
  title text not null,
  config jsonb not null default '{}'::jsonb,
  kiosk_clue text not null default '',
  phone_prompt text not null default '',
  hints text[] not null default '{}'::text[],
  digit_reward text,
  expected_tag_id text references public.hunt_tags (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint hunt_steps_digit_check
    check (digit_reward is null or digit_reward ~ '^[0-9]$'),
  unique (hunt_id, sort_order)
);

create index hunt_steps_household_id_idx on public.hunt_steps (household_id);
create index hunt_steps_hunt_id_idx on public.hunt_steps (hunt_id, sort_order);

create table public.hunt_sessions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  hunt_id uuid not null references public.hunts (id) on delete cascade,
  join_code text not null unique,
  status text not null default 'lobby'
    check (status in ('lobby', 'active', 'completed', 'abandoned')),
  current_step_order integer not null default 0,
  started_at timestamptz,
  completed_at timestamptz,
  hints_used integer not null default 0 check (hints_used >= 0),
  revealed_digits text[] not null default '{}'::text[],
  timer_started_at timestamptz,
  timer_limit_seconds integer check (timer_limit_seconds is null or timer_limit_seconds > 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index hunt_sessions_household_id_idx on public.hunt_sessions (household_id);
create index hunt_sessions_hunt_id_idx on public.hunt_sessions (hunt_id);
create index hunt_sessions_active_idx on public.hunt_sessions (household_id, status)
  where status in ('lobby', 'active');

create table public.hunt_session_players (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade
    default public.current_household_id(),
  session_id uuid not null references public.hunt_sessions (id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default timezone('utc', now())
);

create index hunt_session_players_session_id_idx on public.hunt_session_players (session_id);

create trigger hunt_step_templates_set_updated_at
before update on public.hunt_step_templates
for each row execute function public.set_updated_at();

create trigger hunts_set_updated_at
before update on public.hunts
for each row execute function public.set_updated_at();

create trigger hunt_steps_set_updated_at
before update on public.hunt_steps
for each row execute function public.set_updated_at();

create trigger hunt_sessions_set_updated_at
before update on public.hunt_sessions
for each row execute function public.set_updated_at();

alter table public.hunt_step_templates enable row level security;
alter table public.hunts enable row level security;
alter table public.hunt_tags enable row level security;
alter table public.hunt_steps enable row level security;
alter table public.hunt_sessions enable row level security;
alter table public.hunt_session_players enable row level security;

create policy hunt_step_templates_select on public.hunt_step_templates
for select to authenticated using (household_id = public.current_household_id());
create policy hunt_step_templates_insert on public.hunt_step_templates
for insert to authenticated with check (household_id = public.current_household_id());
create policy hunt_step_templates_update on public.hunt_step_templates
for update to authenticated
using (household_id = public.current_household_id())
with check (household_id = public.current_household_id());
create policy hunt_step_templates_delete on public.hunt_step_templates
for delete to authenticated using (household_id = public.current_household_id());

create policy hunts_select on public.hunts
for select to authenticated using (household_id = public.current_household_id());
create policy hunts_insert on public.hunts
for insert to authenticated with check (household_id = public.current_household_id());
create policy hunts_update on public.hunts
for update to authenticated
using (household_id = public.current_household_id())
with check (household_id = public.current_household_id());
create policy hunts_delete on public.hunts
for delete to authenticated using (household_id = public.current_household_id());

create policy hunt_tags_select on public.hunt_tags
for select to authenticated using (household_id = public.current_household_id());
create policy hunt_tags_insert on public.hunt_tags
for insert to authenticated with check (household_id = public.current_household_id());
create policy hunt_tags_update on public.hunt_tags
for update to authenticated
using (household_id = public.current_household_id())
with check (household_id = public.current_household_id());
create policy hunt_tags_delete on public.hunt_tags
for delete to authenticated using (household_id = public.current_household_id());

create policy hunt_steps_select on public.hunt_steps
for select to authenticated using (household_id = public.current_household_id());
create policy hunt_steps_insert on public.hunt_steps
for insert to authenticated with check (household_id = public.current_household_id());
create policy hunt_steps_update on public.hunt_steps
for update to authenticated
using (household_id = public.current_household_id())
with check (household_id = public.current_household_id());
create policy hunt_steps_delete on public.hunt_steps
for delete to authenticated using (household_id = public.current_household_id());

create policy hunt_sessions_select on public.hunt_sessions
for select to authenticated using (household_id = public.current_household_id());
create policy hunt_sessions_insert on public.hunt_sessions
for insert to authenticated with check (household_id = public.current_household_id());
create policy hunt_sessions_update on public.hunt_sessions
for update to authenticated
using (household_id = public.current_household_id())
with check (household_id = public.current_household_id());
create policy hunt_sessions_delete on public.hunt_sessions
for delete to authenticated using (household_id = public.current_household_id());

create policy hunt_session_players_select on public.hunt_session_players
for select to authenticated using (household_id = public.current_household_id());
create policy hunt_session_players_insert on public.hunt_session_players
for insert to authenticated with check (household_id = public.current_household_id());
create policy hunt_session_players_delete on public.hunt_session_players
for delete to authenticated using (household_id = public.current_household_id());

alter publication supabase_realtime add table public.hunt_sessions;
alter publication supabase_realtime add table public.hunt_session_players;

create or replace function public.hunt_join_code()
returns text
language plpgsql
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.hunt_sessions where join_code = code);
  end loop;
  return code;
end;
$$;

revoke all on function public.hunt_join_code() from public, anon, authenticated;

create or replace function public.start_hunt_session(p_hunt_id uuid, p_timer_limit_seconds integer default null)
returns public.hunt_sessions
language plpgsql
security invoker
set search_path = public
as $$
declare
  h public.hunts%rowtype;
  sess public.hunt_sessions%rowtype;
begin
  select * into h from public.hunts
  where id = p_hunt_id and household_id = public.current_household_id();
  if h.id is null then
    raise exception 'Hunt not found';
  end if;
  if h.status = 'archived' then
    raise exception 'Hunt is archived';
  end if;

  update public.hunt_sessions
  set status = 'abandoned', updated_at = timezone('utc', now())
  where household_id = public.current_household_id()
    and status in ('lobby', 'active');

  insert into public.hunt_sessions (
    hunt_id, join_code, status, current_step_order,
    started_at, timer_started_at, timer_limit_seconds
  ) values (
    p_hunt_id,
    public.hunt_join_code(),
    'active',
    0,
    timezone('utc', now()),
    timezone('utc', now()),
    p_timer_limit_seconds
  )
  returning * into sess;

  return sess;
end;
$$;

revoke all on function public.start_hunt_session(uuid, integer) from public, anon;
grant execute on function public.start_hunt_session(uuid, integer) to authenticated;

create or replace function public.abandon_hunt_session(p_session_id uuid)
returns public.hunt_sessions
language plpgsql
security invoker
set search_path = public
as $$
declare
  sess public.hunt_sessions%rowtype;
begin
  update public.hunt_sessions
  set status = 'abandoned', updated_at = timezone('utc', now())
  where id = p_session_id
    and household_id = public.current_household_id()
    and status in ('lobby', 'active')
  returning * into sess;
  if sess.id is null then
    raise exception 'Session not found or already ended';
  end if;
  return sess;
end;
$$;

revoke all on function public.abandon_hunt_session(uuid) from public, anon;
grant execute on function public.abandon_hunt_session(uuid) to authenticated;

create or replace function public.use_hunt_hint(p_session_id uuid)
returns public.hunt_sessions
language plpgsql
security invoker
set search_path = public
as $$
declare
  sess public.hunt_sessions%rowtype;
begin
  update public.hunt_sessions
  set hints_used = hints_used + 1, updated_at = timezone('utc', now())
  where id = p_session_id
    and household_id = public.current_household_id()
    and status = 'active'
  returning * into sess;
  if sess.id is null then
    raise exception 'Active session not found';
  end if;
  return sess;
end;
$$;

revoke all on function public.use_hunt_hint(uuid) from public, anon;
grant execute on function public.use_hunt_hint(uuid) to authenticated;
