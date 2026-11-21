-- Mobile app onboarding: a signed-up person joins the household with an invite code,
-- then links their login to one member ("Pick who you are").

alter table public.households
  add column invite_code text not null
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

create unique index households_invite_code_uidx on public.households (invite_code);

/** Create a person profile in the household that owns `p_code`. No-op if one already exists. */
create or replace function public.join_household(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  existing uuid;
  target uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;

  select household_id into existing from public.profiles where id = auth.uid();
  if existing is not null then
    return existing;
  end if;

  select id into target
  from public.households
  where invite_code = upper(trim(coalesce(p_code, '')));
  if target is null then
    raise exception 'That code doesn''t match a household';
  end if;

  insert into public.profiles (id, household_id, kind)
  values (auth.uid(), target, 'person');
  return target;
end;
$$;

revoke all on function public.join_household(text) from public;
grant execute on function public.join_household(text) to authenticated;

/**
 * Link the signed-in person to one member. Parent members need the household PIN.
 * A login links to at most one member; claiming another moves the link.
 */
create or replace function public.claim_member(p_member uuid, p_pin text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.members%rowtype;
begin
  if public.current_profile_kind() is distinct from 'person' then
    raise exception 'Only a person account can claim a member';
  end if;

  select * into m
  from public.members
  where id = p_member and household_id = public.current_household_id();
  if m.id is null then
    raise exception 'Member not found';
  end if;
  if m.user_id is not null and m.user_id <> auth.uid() then
    raise exception '% is already linked to another phone', m.name;
  end if;
  if m.role = 'parent' and not public.verify_parent_pin(p_pin) then
    raise exception 'That PIN didn''t match';
  end if;

  update public.members
  set user_id = null
  where user_id = auth.uid() and id <> p_member;

  update public.members set user_id = auth.uid() where id = p_member;
end;
$$;

revoke all on function public.claim_member(uuid, text) from public;
grant execute on function public.claim_member(uuid, text) to authenticated;
