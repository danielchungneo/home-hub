-- Drinks of the week: one cocktail + one mocktail per household per week, written only by the
-- `drinks` edge function (Sunday pg_cron, or the kiosk when this week's are missing).
-- Saving copies the drink into recipes; "Not for us" removes that recipe again. Both verdicts
-- feed the next week's prompt.

create table public.weekly_drinks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  week_of date not null,               -- Sunday that starts the household-local week (kiosk startOfWeek)
  kind text not null check (kind in ('cocktail', 'mocktail')),
  drink jsonb not null,                -- { title, blurb, glass, color, servings, prepMin, ingredients, steps }
  model text not null,
  verdict text check (verdict in ('liked', 'disliked')),
  recipe_id uuid references public.recipes (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (household_id, week_of, kind)
);

create index weekly_drinks_household_week_idx on public.weekly_drinks (household_id, week_of desc);
create index weekly_drinks_recipe_id_idx on public.weekly_drinks (recipe_id);

create trigger weekly_drinks_set_updated_at
before update on public.weekly_drinks
for each row execute function public.set_updated_at();

alter table public.weekly_drinks enable row level security;

-- Written by the service role (edge function) and the RPCs below. Household can read.
create policy weekly_drinks_select on public.weekly_drinks
for select to authenticated
using (household_id = public.current_household_id());

alter publication supabase_realtime add table public.weekly_drinks;

-- Save a drink of the week into the recipe box (idempotent). Returns the recipe id.
create or replace function public.save_weekly_drink(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.weekly_drinks;
  prep integer;
  new_id uuid;
begin
  select * into d
    from public.weekly_drinks
    where id = p_id and household_id = public.current_household_id()
    for update;
  if not found then
    raise exception 'Drink not found';
  end if;

  if d.recipe_id is not null and exists (select 1 from public.recipes r where r.id = d.recipe_id) then
    update public.weekly_drinks set verdict = 'liked' where id = d.id;
    return d.recipe_id;
  end if;

  prep := greatest(0, coalesce((d.drink ->> 'prepMin')::integer, 5));
  insert into public.recipes (household_id, title, servings, prep_min, cook_min, ingredients, steps, tags, color, icon)
  values (
    d.household_id,
    coalesce(nullif(trim(d.drink ->> 'title'), ''), initcap(d.kind)),
    greatest(1, coalesce((d.drink ->> 'servings')::integer, 2)),
    prep,
    0,
    coalesce(d.drink -> 'ingredients', '[]'::jsonb),
    coalesce(d.drink -> 'steps', '[]'::jsonb),
    array['Drink', case when prep <= 30 then 'Quick' when prep <= 60 then 'Medium' else 'Long' end],
    'ocean',
    'glass'
  )
  returning id into new_id;

  update public.weekly_drinks set verdict = 'liked', recipe_id = new_id where id = d.id;
  return new_id;
end;
$$;

-- "Not for us": remember the verdict and take the drink back out of the recipe box.
-- The client removes the recipe's photo from storage (if someone added one).
create or replace function public.dislike_weekly_drink(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.weekly_drinks;
begin
  select * into d
    from public.weekly_drinks
    where id = p_id and household_id = public.current_household_id()
    for update;
  if not found then
    raise exception 'Drink not found';
  end if;

  if d.recipe_id is not null then
    -- meal_plan rows with only a recipe_id would violate meal_plan_entry_check after ON DELETE SET NULL.
    delete from public.meal_plan where recipe_id = d.recipe_id;
    delete from public.recipes where id = d.recipe_id and household_id = d.household_id;
  end if;

  update public.weekly_drinks set verdict = 'disliked', recipe_id = null where id = d.id;
end;
$$;

revoke all on function public.save_weekly_drink(uuid) from public;
revoke all on function public.dislike_weekly_drink(uuid) from public;
grant execute on function public.save_weekly_drink(uuid) to authenticated;
grant execute on function public.dislike_weekly_drink(uuid) to authenticated;

-- Mix the new drinks every Sunday morning via pg_cron + pg_net.
-- Requires vault secrets `project_url` and `service_role_key` (same as coach-daily).
-- 11:00 UTC ≈ 5am Central / 6am Eastern in winter.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

create or replace function public.invoke_weekly_drinks()
returns bigint
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  project_url text;
  service_key text;
  request_id bigint;
begin
  select decrypted_secret into project_url
    from vault.decrypted_secrets
    where name = 'project_url'
    limit 1;

  select decrypted_secret into service_key
    from vault.decrypted_secrets
    where name = 'service_role_key'
    limit 1;

  if project_url is null or service_key is null then
    raise exception 'weekly-drinks cron requires vault secrets project_url and service_role_key';
  end if;

  select net.http_post(
    url := rtrim(project_url, '/') || '/functions/v1/drinks',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || service_key
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  ) into request_id;

  return request_id;
end;
$$;

revoke all on function public.invoke_weekly_drinks() from public;

do $$
begin
  perform cron.unschedule('weekly-drinks');
exception when others then
  null;
end $$;

select cron.schedule(
  'weekly-drinks',
  '0 11 * * 0',
  $$select public.invoke_weekly_drinks();$$
);
