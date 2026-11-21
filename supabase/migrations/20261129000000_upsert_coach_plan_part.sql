-- Mobile strength merge: write only one part of today's coach plan without wiping the other.
-- model tags authorship so the morning coach can preserve mobile strength and still fill cardio.

create or replace function public.upsert_coach_plan_part(
  p_member uuid,
  p_date date,
  p_part text,
  p_fragment jsonb,
  p_model text default 'mobile'
)
returns public.coach_plans
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.coach_plans;
  v_plan jsonb;
  v_model text;
  v_placeholder_cardio jsonb := jsonb_build_object(
    'kind', 'walk',
    'title', 'Cardio coming…',
    'minutes', 20,
    'effort', 'Easy',
    'why', '',
    'points', 15
  );
  v_placeholder_strength jsonb := jsonb_build_object(
    'title', 'Strength coming…',
    'focus', 'Full body',
    'minutes', 15,
    'rounds', 2,
    'exercises', '[]'::jsonb,
    'why', '',
    'points', 20
  );
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if public.current_household_id() is null then
    raise exception 'Join a household first';
  end if;
  if not exists (
    select 1 from public.members m
    where m.id = p_member and m.household_id = public.current_household_id()
  ) then
    raise exception 'Member not found';
  end if;
  if p_part not in ('cardio', 'strength', 'meta') then
    raise exception 'Invalid plan part';
  end if;
  if p_fragment is null or jsonb_typeof(p_fragment) <> 'object' then
    raise exception 'fragment must be a jsonb object';
  end if;

  select * into v_row
  from public.coach_plans
  where member_id = p_member and date = p_date;

  if v_row.member_id is null then
    v_plan := jsonb_build_object(
      'note', '',
      'readiness', 'steady',
      'basedOn', '',
      'cardio', v_placeholder_cardio,
      'strength', v_placeholder_strength
    );
    if p_part = 'meta' then
      v_plan := v_plan || p_fragment;
    else
      v_plan := jsonb_set(v_plan, array[p_part], p_fragment, true);
    end if;
    insert into public.coach_plans (member_id, date, plan, model)
    values (p_member, p_date, v_plan, coalesce(nullif(trim(p_model), ''), 'mobile'))
    returning * into v_row;
    return v_row;
  end if;

  v_plan := v_row.plan;
  if p_part = 'meta' then
    v_plan := v_plan || p_fragment;
  else
    v_plan := jsonb_set(coalesce(v_plan, '{}'::jsonb), array[p_part], p_fragment, true);
  end if;

  v_model := coalesce(v_row.model, 'coach');
  if p_model is not null and length(trim(p_model)) > 0 then
    if v_model = p_model then
      null;
    elsif position(p_model in v_model) = 0 then
      v_model := v_model || '+' || p_model;
    end if;
  end if;

  update public.coach_plans
  set plan = v_plan, model = v_model
  where member_id = p_member and date = p_date
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.upsert_coach_plan_part(uuid, date, text, jsonb, text) from public;
grant execute on function public.upsert_coach_plan_part(uuid, date, text, jsonb, text) to authenticated;
