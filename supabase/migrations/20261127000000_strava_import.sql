-- Strava webhook import: upsert activities and optionally complete today's cardio (+15★).

create or replace function public.import_strava_activity(
  p_member uuid,
  p_external_id text,
  p_kind text,
  p_title text,
  p_minutes int,
  p_distance_mi numeric default null,
  p_date date default null
)
returns public.activities
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hh     uuid;
  v_tz     text;
  v_today  date;
  v_date   date;
  v_row    public.activities;
  v_awarded boolean := false;
begin
  if p_external_id is null or length(trim(p_external_id)) = 0 then
    raise exception 'external_id required';
  end if;
  if p_kind not in ('run', 'walk', 'bike', 'swim') then
    raise exception 'Unsupported kind %', p_kind;
  end if;
  if p_minutes is null or p_minutes < 1 or p_minutes > 600 then
    raise exception 'minutes out of range';
  end if;

  select m.household_id, h.timezone
    into v_hh, v_tz
  from public.members m
  join public.households h on h.id = m.household_id
  where m.id = p_member;

  if v_hh is null then
    raise exception 'Unknown member';
  end if;

  v_today := (timezone(coalesce(v_tz, 'America/New_York'), now()))::date;
  v_date := coalesce(p_date, v_today);

  insert into public.activities (
    member_id, date, kind, title, minutes, distance_mi, source, external_id, plan_part
  )
  values (
    p_member,
    v_date,
    p_kind,
    left(coalesce(nullif(trim(p_title), ''), initcap(p_kind)), 80),
    p_minutes,
    p_distance_mi,
    'strava',
    trim(p_external_id),
    null
  )
  on conflict (source, external_id) do update
    set
      kind = excluded.kind,
      title = excluded.title,
      minutes = excluded.minutes,
      distance_mi = excluded.distance_mi,
      date = excluded.date
      -- never clear an existing plan_part on update
  returning * into v_row;

  -- Award today's cardio once: Strava cardio on household-today with an open plan slot.
  if v_row.plan_part is null
     and v_date = v_today
     and exists (
       select 1 from public.coach_plans
       where member_id = p_member and date = v_today
     )
     and not exists (
       select 1 from public.activities
       where member_id = p_member and date = v_today and plan_part = 'cardio'
     )
  then
    begin
      update public.activities
        set plan_part = 'cardio'
      where id = v_row.id
        and plan_part is null
      returning * into v_row;

      if found and v_row.plan_part = 'cardio' then
        insert into public.points_ledger (household_id, member_id, delta, reason)
        values (v_hh, p_member, 15, 'Workout · ' || v_row.title);
        v_awarded := true;
      end if;
    exception
      when unique_violation then
        -- Another activity already claimed today's cardio.
        null;
    end;
  end if;

  if not v_awarded then
    select * into v_row
    from public.activities
    where source = 'strava' and external_id = trim(p_external_id);
  end if;

  return v_row;
end;
$$;

revoke all on function public.import_strava_activity(uuid, text, text, text, int, numeric, date)
  from public, anon, authenticated;
grant execute on function public.import_strava_activity(uuid, text, text, text, int, numeric, date)
  to service_role;

-- Safe, token-free view of linked Strava athletes for Settings.
-- Owner-run (security_invoker off) so it can read integrations despite revoked client grants.
create or replace view public.strava_links as
select
  i.id,
  i.household_id,
  nullif(i.meta->>'member_id', '')::uuid as member_id,
  i.account_key as athlete_id,
  coalesce(nullif(i.meta->>'athlete_name', ''), i.account_key) as athlete_name,
  i.updated_at as linked_at
from public.integrations i
where i.provider = 'strava'
  and i.household_id = public.current_household_id();

alter view public.strava_links set (security_invoker = false);

revoke all on public.strava_links from public, anon;
grant select on public.strava_links to authenticated;
grant select on public.strava_links to service_role;
